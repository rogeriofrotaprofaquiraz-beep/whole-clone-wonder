import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { readGatewayResponse } from "../_shared/gatewayResponse.ts";
import { answerIndex, cleanOptions, hasLetterOnlyOption } from "../_shared/answerOptions.ts";

const AREA_LABELS: Record<string, string> = {
  organica: "Química Orgânica (hidrocarbonetos, funções orgânicas, isomeria, nomenclatura IUPAC, reações orgânicas)",
  inorganica: "Química Inorgânica (ácidos, bases, sais, óxidos, reações inorgânicas, funções inorgânicas)",
  geral: "Química Geral (estrutura atômica, tabela periódica, ligações químicas, estequiometria, soluções)",
  ambiental: "Química Ambiental (poluição do ar/água, aquecimento global, efeito estufa, camada de ozônio, chuva ácida, sustentabilidade)",
  farmacologia: "Química das Drogas / Farmacologia (analgésicos, antibióticos, anestésicos, vitaminas, princípios ativos, dosagem)",
  ciencias: "Ciências da Natureza do Ensino Fundamental (seres vivos, plantas, corpo humano, ecologia, matéria e energia, Terra e Universo) — BNCC",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    if (!lovableKey) return json({ error: "Missing LOVABLE_API_KEY" }, 500);

    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(url, service);
    const { data: isAdmin } = await admin.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) return json({ error: "Forbidden — admin only" }, 403);

    const { area, count = 10, difficulty = 2, topic, school_level = "medio", content = "", discipline, discipline_label, game, game_label, word_answer } = await req.json();
    if (!area || !AREA_LABELS[area]) return json({ error: "Invalid area" }, 400);
    const LEVEL_LABELS: Record<string, string> = {
      fundamental: "Ensino Fundamental II (linguagem acessível, sem fórmulas complexas)",
      medio: "Ensino Médio",
      olimpiada: "Olimpíada de Química/Ciências (raciocínio aprofundado, estilo OBQ/ONC)",
      superior: "Ensino Superior (nível universitário)",
    };
    const level = LEVEL_LABELS[school_level] ? school_level : "medio";
    const levelLabel = LEVEL_LABELS[level];
    const n = Math.min(Math.max(parseInt(String(count)) || 10, 1), 25);

    const sys = `Você é um professor de ciências e química brasileiro criando questões de múltipla escolha. Responda APENAS com JSON válido, sem markdown.`;
    const userPrompt = `Crie ${n} questões objetivas em PORTUGUÊS sobre ${discipline_label ? discipline_label + " — " : ""}${AREA_LABELS[area]}${topic ? ` — tópico: ${topic}` : ""}.
Público-alvo: ${levelLabel}. Dificuldade: ${difficulty}/5.
${game_label ? `As questões serão usadas no jogo "${game_label}".` : ""}${word_answer ? " A resposta correta de cada questão deve ser UMA ÚNICA PALAVRA (3 a 12 letras, sem espaços), para caber em jogos de palavras." : ""}
Cada questão com EXATAMENTE 4 alternativas plausíveis e uma única correta. Inclua explicação curta e uma MINI-AULA (\"lesson\", 2 a 4 frases) que ensine o conceito ANTES da pergunta, sem revelar a resposta.${content ? `\nBaseie-se EXCLUSIVAMENTE neste CONTEÚDO/PLANEJAMENTO do professor:\n"""\n${String(content).slice(0,12000)}\n"""` : ""}

Retorne JSON:
{ "questions": [ { "question": "...", "options": ["texto da alternativa 1","texto da alternativa 2","texto da alternativa 3","texto da alternativa 4"], "correct_index": 0, "explanation": "...", "lesson": "...", "topic": "...", "hint": "dica curta sem revelar a resposta" } ] }`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${lovableKey}` },
      body: JSON.stringify({
        model: "google/gemini-3.8-flash",
        messages: [{ role: "system", content: sys }, { role: "user", content: userPrompt }],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiResp.ok) {
      const text = await aiResp.text();
      if (aiResp.status === 429) return json({ error: "Rate limit, tente em instantes" }, 429);
      if (aiResp.status === 402) return json({ error: "Os créditos de IA do espaço de trabalho acabaram. Adicione créditos em Configurações → Planos e créditos." }, 402);
      return json({ error: "AI error: " + text }, 500);
    }
    const aiData = await readGatewayResponse(aiResp);
    const aiText = aiData.choices?.[0]?.message?.content ?? "{}";
    let parsed: any;
    try { parsed = JSON.parse(aiText); } catch { return json({ error: "Resposta da IA não é JSON" }, 500); }
    const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (!questions.length) return json({ error: "Nenhuma questão gerada" }, 500);

    const rows = questions.slice(0, n).map((q: any) => {
      const options = cleanOptions(Array.isArray(q.options) ? q.options.slice(0, 4) : []);
      const correct = answerIndex(q.correct_index ?? q.answer, options);
      return {
      area, topic: (topic && String(topic).trim()) || q.topic || null, difficulty, school_level: level,
      question: String(q.question ?? "").trim(),
      options,
      correct_index: correct,
      answer_text: options[correct] ?? null,
      explanation: q.explanation ?? null,
      lesson: q.lesson ?? null,
      created_by: user.id,
      discipline: discipline ? String(discipline) : null,
      games: game ? [String(game)] : [],
      hint: q.hint ? String(q.hint) : null,
    }; }).filter((r: any) => r.question && r.options.length === 4 && r.correct_index >= 0 && !hasLetterOnlyOption(r.options));

    const { data: inserted, error: insErr } = await admin.from("chem_questions").insert(rows).select("id");
    if (insErr) return json({ error: "DB error: " + insErr.message }, 500);

    return json({ inserted: inserted?.length ?? 0, area });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
