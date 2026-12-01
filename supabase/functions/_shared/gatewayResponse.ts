// Lê tanto JSON comum quanto respostas SSE ("data: {...}") do Gateway.
// Algumas falhas e respostas transmitidas chegam como eventos mesmo quando
// a chamada original não pediu streaming; o aplicativo sempre recebe JSON.
export function parseGatewayPayload(raw: string): any {
  const text = raw.trim();
  if (!text) throw new Error("A IA retornou uma resposta vazia.");

  try {
    return JSON.parse(text);
  } catch {
    const events: any[] = [];

    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        events.push(JSON.parse(payload));
      } catch {
        // Ignora apenas keep-alives ou eventos que não carregam JSON.
      }
    }

    if (!events.length) throw new Error("A IA retornou um formato de resposta não suportado.");

    const completeMessage = [...events].reverse().find((event) => {
      const message = event?.choices?.[0]?.message;
      return typeof message?.content === "string" || message?.images;
    });
    if (completeMessage) return completeMessage;

    const deltaContent = events.map((event) => {
      const chatDelta = event?.choices?.[0]?.delta?.content;
      if (typeof chatDelta === "string") return chatDelta;
      if (event?.type === "response.output_text.delta" && typeof event?.delta === "string") return event.delta;
      return "";
    }).join("");
    const completedContent = deltaContent ? "" : events.map((event) =>
      event?.type === "response.output_text.done" && typeof event?.text === "string" ? event.text : ""
    ).join("");
    const content = deltaContent || completedContent;

    const withImages = [...events].reverse().find((event) =>
      event?.choices?.[0]?.message?.images || event?.choices?.[0]?.delta?.images
    );
    const images = withImages?.choices?.[0]?.message?.images ?? withImages?.choices?.[0]?.delta?.images;

    if (content || images) {
      return { choices: [{ message: { content, ...(images ? { images } : {}) } }] };
    }

    const withImage = [...events].reverse().find((event) =>
      typeof event?.b64_json === "string" || typeof event?.data?.[0]?.b64_json === "string"
    );
    const b64 = withImage?.b64_json ?? withImage?.data?.[0]?.b64_json;
    if (b64) return { data: [{ b64_json: b64 }] };

    // Preserva eventos de erro para as regras de crédito, limite e recusa.
    return events[events.length - 1];
  }
}

export async function readGatewayResponse(response: Response): Promise<any> {
  return parseGatewayPayload(await response.text());
}
