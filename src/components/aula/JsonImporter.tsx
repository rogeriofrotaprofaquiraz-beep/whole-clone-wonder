import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { answerIndex, cleanOptions, hasLetterOnlyOption } from "@/lib/questionImport";
import { toast } from "sonner";
import { FileJson, Loader2, Upload } from "lucide-react";
import { AREAS, AreaValue } from "@/lib/aula";

type Detected = {
  elements: any[];
  questions: any[];
  terms: any[];
};

const VALID_AREAS = new Set(AREAS.map((a) => a.value));

function toArea(v: any): AreaValue {
  const s = String(v ?? "").toLowerCase().trim();
  return (VALID_AREAS.has(s as AreaValue) ? s : "geral") as AreaValue;
}

function isSchemaOnly(json: any): boolean {
  if (!json || typeof json !== "object") return false;
  const hasPages = Array.isArray(json.pages);
  const hasEntities =
    Array.isArray(json.entities) &&
    json.entities.every(
      (e: any) => e && typeof e === "object" && "key_fields" in e && !("symbol" in e) && !("question" in e)
    );
  if (hasPages && hasEntities) return true;
  // Backup de módulo Base44 (ex: perfil_progressao)
  if (json.module && json.structure && json.data && typeof json.data === "object") return true;
  return false;
}

function detect(json: any): Detected {
  const out: Detected = { elements: [], questions: [], terms: [] };
  // Base44 backup shape: { elements: [...], questions: [...] } or { data: { ... } }
  const root = json?.data ?? json;
  const buckets: any[] = Array.isArray(root) ? [root] : [root];
  for (const b of buckets) {
    if (Array.isArray(b?.elements)) out.elements.push(...b.elements);
    if (Array.isArray(b?.questions)) out.questions.push(...b.questions);
    if (Array.isArray(b?.terms)) out.terms.push(...b.terms);
    if (Array.isArray(b)) {
      // Heurística pelo formato
      for (const item of b) {
        if (item?.symbol && (item?.number || item?.atomic_number)) out.elements.push(item);
        else if (item?.question && (item?.options || item?.option_a)) out.questions.push(item);
        else if (item?.term && item?.clue) out.terms.push(item);
      }
    }
  }
  return out;
}


function normElement(e: any) {
  const number = Number(e.number ?? e.atomic_number ?? 0);
  const symbol = String(e.symbol ?? "").trim();
  const { number: _n, symbol: _s, name, hero_name, hero_description, description, image, hero_image, image_url, ...rest } = e;
  return {
    number,
    symbol,
    name: name ?? hero_name ?? symbol,
    hero_name: hero_name ?? name ?? symbol,
    hero_description: hero_description ?? description ?? null,
    hero_image: hero_image ?? image_url ?? image ?? null,
    attributes: rest,
  };
}

function normQuestion(q: any, userId: string) {
  const options = cleanOptions(Array.isArray(q.options) ? q.options : [q.option_a, q.option_b, q.option_c, q.option_d]);
  const rawAnswer = q.correct_index ?? q.correct ?? q.answer_text ?? q.answer;
  const correct_index = rawAnswer === undefined || rawAnswer === null || rawAnswer === "" ? 0 : answerIndex(rawAnswer, options);
  return {
    area: toArea(q.area),
    school_level: (q.school_level ?? "medio") as string,
    difficulty: Math.max(1, Math.min(5, Number(q.difficulty) || 2)),
    topic: q.topic ?? null,
    question: String(q.question ?? "").trim(),
    options,
    correct_index,
    answer_text: options[correct_index] ?? null,
    explanation: q.explanation ?? null,
    created_by: userId,
  };
}

function normTerm(t: any, userId: string) {
  return {
    area: toArea(t.area),
    school_level: (t.school_level ?? "medio") as string,
    difficulty: Math.max(1, Math.min(5, Number(t.difficulty) || 2)),
    term: String(t.term ?? "")
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Z]/g, ""),
    clue: String(t.clue ?? "").trim(),
    created_by: userId,
  };
}

// ---- Migração de dados do módulo perfil_progressao (Base44) ----
type ModuleData = {
  playerAvatars?: any[];
  playerStats?: any[];
  activityLogs?: any[];
};

async function migrateModuleData(data: ModuleData) {
  const result = { avatars: 0, stats: 0, logs: 0, skipped: 0, total: 0 };
  const avatars = data.playerAvatars ?? [];
  const stats = data.playerStats ?? [];
  const logs = data.activityLogs ?? [];

  const collect = (arr: any[], keys: string[]) =>
    arr.flatMap((r) => keys.map((k) => r?.[k])).filter((v) => typeof v === "string" && v.includes("@"));
  const emails = Array.from(
    new Set(
      [
        ...collect(avatars, ["created_by", "user_email"]),
        ...collect(stats, ["created_by", "user_email"]),
        ...collect(logs, ["user_email", "created_by"]),
      ].map((e: string) => e.toLowerCase())
    )
  );

  const emailToId = new Map<string, string>();
  if (emails.length) {
    const { data: mapping, error } = await (supabase as any).rpc("lookup_user_ids_by_emails", { _emails: emails });
    if (error) throw error;
    for (const row of mapping ?? []) emailToId.set(row.email, row.user_id);
  }

  const idFor = (rec: any, keys: string[]) => {
    for (const k of keys) {
      const v = rec?.[k];
      if (typeof v === "string" && v.includes("@")) {
        const id = emailToId.get(v.toLowerCase());
        if (id) return id;
      }
    }
    return null;
  };

  if (avatars.length) {
    const rows = avatars
      .map((a) => {
        const uid = idFor(a, ["created_by", "user_email"]);
        if (!uid) return null;
        return {
          user_id: uid,
          gender: a.gender ?? null,
          body_type: a.body_type ?? null,
          skin_tone: a.skin_tone ?? null,
          hair_style: a.hair_style ?? null,
          hair_color: a.hair_color ?? null,
          outfit: a.outfit ?? null,
          background: a.background ?? null,
          accessories: Array.isArray(a.accessories) ? a.accessories : [],
          avatar_url: a.avatar_url ?? null,
          unlocked_items: Array.isArray(a.unlocked_items) ? a.unlocked_items : [],
          total_earnings: Number(a.total_earnings ?? 0),
        };
      })
      .filter(Boolean) as any[];
    result.skipped += avatars.length - rows.length;
    if (rows.length) {
      const { error } = await (supabase as any).from("player_avatars").upsert(rows, { onConflict: "user_id" });
      if (error) throw error;
      result.avatars = rows.length;
      const wallets = avatars
        .map((a) => {
          const uid = idFor(a, ["created_by", "user_email"]);
          if (!uid) return null;
          return { user_id: uid, coins: Number(a.coins ?? 0), lifetime_coins: Number(a.total_earnings ?? a.coins ?? 0) };
        })
        .filter(Boolean) as any[];
      if (wallets.length) await (supabase as any).from("player_wallet").upsert(wallets, { onConflict: "user_id" });
    }
  }

  if (stats.length) {
    const rows = stats
      .map((s) => {
        const uid = idFor(s, ["created_by", "user_email"]);
        if (!uid) return null;
        return {
          user_id: uid,
          display_name: s.display_name ?? null,
          avatar_url: s.avatar_url ?? null,
          ranking_points: Number(s.ranking_points ?? 1000),
          total_games: Number(s.total_games ?? 0),
          total_wins: Number(s.total_wins ?? 0),
          total_losses: Number(s.total_losses ?? 0),
          total_draws: Number(s.total_draws ?? 0),
          win_streak: Number(s.win_streak ?? 0),
          best_win_streak: Number(s.best_win_streak ?? 0),
          favorite_element: s.favorite_element ?? null,
        };
      })
      .filter(Boolean) as any[];
    result.skipped += stats.length - rows.length;
    if (rows.length) {
      const { error } = await (supabase as any).from("player_stats").upsert(rows, { onConflict: "user_id" });
      if (error) throw error;
      result.stats = rows.length;
    }
  }

  if (logs.length) {
    const rows = logs
      .map((l) => {
        const uid = idFor(l, ["user_email", "created_by"]);
        if (!uid) return null;
        return {
          user_id: uid,
          action: String(l.action ?? "unknown"),
          path: l.page ?? l.path ?? null,
          page: l.page ?? null,
          session_id: l.session_id ?? null,
          user_email: l.user_email ?? null,
          user_name: l.user_name ?? null,
          duration_seconds: l.duration_seconds ?? null,
          metadata: l.metadata ?? null,
          created_at: l.created_date ?? l.created_at ?? new Date().toISOString(),
        };
      })
      .filter(Boolean) as any[];
    result.skipped += logs.length - rows.length;
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500);
      const { error } = await (supabase as any).from("activity_logs").insert(chunk);
      if (error) throw error;
      result.logs += chunk.length;
    }
  }

  result.total = result.avatars + result.stats + result.logs;
  return result;
}

export function JsonImporter({ onImported }: { onImported?: () => void }) {
  const [detected, setDetected] = useState<Detected | null>(null);
  const [schemaJson, setSchemaJson] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFile = async (file: File) => {
    setFileName(file.name);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const schemaOnly = isSchemaOnly(json);
      const d = detect(json);
      setDetected(d);
      setSchemaJson(schemaOnly ? json : null);
      if (schemaOnly) {
        if (json.module) {
          const counts = Object.entries(json.data ?? {})
            .filter(([, v]) => Array.isArray(v))
            .map(([k, v]) => `${k}: ${(v as any[]).length}`)
            .join(", ");
          toast.success(`Módulo "${json.module}" detectado (${counts})`);
        } else {
          toast.success(
            `Estrutura Base44 detectada: ${json.pages?.length ?? 0} páginas, ${json.entities?.length ?? 0} entidades`
          );
        }
      }
      const total = d.elements.length + d.questions.length + d.terms.length;
      if (!total && !schemaOnly) toast.error("Nenhum dado reconhecido no JSON");
      else if (total) toast.success(`Detectado: ${d.elements.length} elementos, ${d.questions.length} questões, ${d.terms.length} termos`);
    } catch (e: any) {
      toast.error("JSON inválido: " + e.message);
      setDetected(null);
      setSchemaJson(null);
    }
  };

  const doImport = async () => {
    if (!detected && !schemaJson) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return toast.error("Faça login");
    setLoading(true);
    try {
      let total = 0;
      if (detected?.elements.length) {
        const rows = detected.elements.map(normElement).filter((e) => e.symbol && e.number);
        const { error } = await supabase
          .from("elements")
          .upsert(rows, { onConflict: "symbol" });
        if (error) throw error;
        total += rows.length;
      }
      if (detected?.questions.length) {
        const rows = detected.questions
          .map((q) => normQuestion(q, user.id))
          .filter((q) => q.question && q.options.length >= 2 && q.correct_index >= 0 && !hasLetterOnlyOption(q.options));
        const { error } = await supabase.from("chem_questions").insert(rows);
        if (error) throw error;
        total += rows.length;
      }
      if (detected?.terms.length) {
        const rows = detected.terms
          .map((t) => normTerm(t, user.id))
          .filter((t) => t.term.length >= 3 && t.term.length <= 16 && t.clue);
        const { error } = await supabase.from("chem_terms").insert(rows);
        if (error) throw error;
        total += rows.length;
      }
      if (schemaJson) {
        const isModule = !!schemaJson.module;
        const summary = schemaJson.summary ?? {};
        const dataObj = schemaJson.data ?? {};
        const moduleCounts = isModule
          ? Object.entries(dataObj)
              .filter(([, v]) => Array.isArray(v))
              .map(([k, v]) => `${k}: ${(v as any[]).length}`)
              .join(", ")
          : "";
        const { error } = await supabase.from("app_blueprints").insert({
          user_id: user.id,
          app_name: schemaJson.app_name ?? schemaJson.module_title ?? schemaJson.module ?? null,
          version: schemaJson.version ?? schemaJson.module ?? null,
          exported_at: schemaJson.exported_at ?? null,
          pages: schemaJson.pages ?? [],
          entities: schemaJson.entities ?? (isModule ? [{ module: schemaJson.module, summary, data_keys: Object.keys(dataObj) }] : []),
          raw: schemaJson,
        });
        if (error) throw error;
        if (isModule) {
          total += schemaJson.total_records ?? 0;
          toast.success(`Módulo "${schemaJson.module}" salvo (${moduleCounts})`);
          // Migra dados do módulo para tabelas reais, vinculando por e-mail
          const migrated = await migrateModuleData(dataObj);
          if (migrated.total) {
            total += migrated.total;
            toast.success(
              `Migrados ${migrated.avatars} avatares, ${migrated.stats} stats, ${migrated.logs} logs (${migrated.skipped} sem e-mail correspondente)`
            );
          }
        } else {
          total += (schemaJson.pages?.length ?? 0) + (schemaJson.entities?.length ?? 0);
          toast.success(
            `Estrutura salva: ${schemaJson.pages?.length ?? 0} páginas + ${schemaJson.entities?.length ?? 0} entidades`
          );
        }
      }
      toast.success(`${total} registros importados`);
      setDetected(null);
      setSchemaJson(null);
      setFileName("");
      onImported?.();
    } catch (e: any) {
      toast.error(e.message || "Falha na importação");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <FileJson className="text-[#4C1D95]" />
        <h3 className="text-lg font-bold">Importar Backup (JSON)</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Aceita backup Base44 (<code>elements</code> / <code>questions</code>) ou arrays soltos de
        elementos, questões ou termos.
      </p>
      <Input
        type="file"
        accept=".json,application/json"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        className="max-w-md"
      />
      {(detected || schemaJson) && (
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap gap-2">
            {fileName && <Badge variant="outline">{fileName}</Badge>}
            {detected && <Badge>Elementos: {detected.elements.length}</Badge>}
            {detected && <Badge>Questões: {detected.questions.length}</Badge>}
            {detected && <Badge>Termos: {detected.terms.length}</Badge>}
            {schemaJson && schemaJson.module ? (
              <>
                <Badge className="bg-[#4C1D95]">Módulo: {schemaJson.module}</Badge>
                {Object.entries(schemaJson.data ?? {})
                  .filter(([, v]) => Array.isArray(v))
                  .map(([k, v]) => (
                    <Badge key={k} className="bg-[#7C3AED]">{k}: {(v as any[]).length}</Badge>
                  ))}
              </>
            ) : schemaJson && (
              <>
                <Badge className="bg-[#4C1D95]">Páginas: {schemaJson.pages?.length ?? 0}</Badge>
                <Badge className="bg-[#7C3AED]">Entidades: {schemaJson.entities?.length ?? 0}</Badge>
              </>
            )}
          </div>
          <Button
            onClick={doImport}
            disabled={loading}
            className="bg-[#4C1D95] hover:bg-[#3B1486]"
          >
            {loading ? <Loader2 className="animate-spin mr-2" size={14} /> : <Upload size={14} className="mr-1" />}
            Importar tudo
          </Button>
        </div>
      )}
    </Card>
  );
}
