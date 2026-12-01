import { describe, expect, it } from "vitest";
import { parseGatewayPayload } from "../../supabase/functions/_shared/gatewayResponse";

describe("parseGatewayPayload", () => {
  it("mantém o comportamento para uma resposta JSON comum", () => {
    const payload = { choices: [{ message: { content: '{"questions":[]}' } }] };
    expect(parseGatewayPayload(JSON.stringify(payload))).toEqual(payload);
  });

  it("reconstrói texto recebido em eventos data da API Responses", () => {
    const raw = [
      'data: {"type":"response.output_text.delta","delta":"{\\"questions\\":"}',
      'data: {"type":"response.output_text.delta","delta":"[]}"}',
      'data: {"type":"response.output_text.done","text":"{\\"questions\\":[]}"}',
      "data: [DONE]",
    ].join("\n");

    const result = parseGatewayPayload(raw);
    expect(JSON.parse(result.choices[0].message.content)).toEqual({ questions: [] });
  });

  it("reconstrói texto recebido em deltas de Chat Completions", () => {
    const raw = [
      'data: {"choices":[{"delta":{"content":"{\\"terms\\":"}}]}',
      'data: {"choices":[{"delta":{"content":"[]}"}}]}',
      "data: [DONE]",
    ].join("\n");

    const result = parseGatewayPayload(raw);
    expect(JSON.parse(result.choices[0].message.content)).toEqual({ terms: [] });
  });

  it("preserva uma imagem recebida em um evento", () => {
    const result = parseGatewayPayload('data: {"type":"image_generation.completed","b64_json":"aW1hZ2Vt"}\ndata: [DONE]');
    expect(result.data[0].b64_json).toBe("aW1hZ2Vt");
  });

  it("rejeita conteúdo que não é JSON nem uma sequência de eventos válida", () => {
    expect(() => parseGatewayPayload("resposta inválida")).toThrow();
  });
});
