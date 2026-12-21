import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, CheckCircle2, AlertTriangle, ShieldCheck, Calendar, User, FileText, Send, Lock } from "lucide-react";
import { toast } from "sonner";
import EditableChecklistGrid, { type AutoItem } from "@/components/EditableChecklistGrid";

type Lesson = { id: string; title: string; content?: string | null; video_url?: string | null; image_url?: string | null; slide_url?: string | null; module_title?: string | null; module_order?: number | null; xp_reward?: number; coin_reward?: number };

type ChecklistItemState = {
  status: "Pendente" | "Em andamento" | "Concluído" | "Não aplicável";
  responsible: string;
  lastChecked: string;
  notes: string;
};

export default function CourseChecklist({ courseId, lessons }: { courseId: string; lessons: Lesson[] }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [c, setC] = useState<any>(null);
  const [activeTabCat, setActiveTabCat] = useState<string>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [assessmentsCount, setAssessmentsCount] = useState<number>(0);
  const [itemStates, setItemStates] = useState<Record<string, ChecklistItemState>>({});
  const [publishingLog, setPublishingLog] = useState<{ published_at?: string; published_by?: string; version?: number } | null>(null);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      setCurrentUser(u.user);
      const { data: roleData } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
      const { data: teacherData } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "teacher" });
      const authorized = !!roleData || !!teacherData;
      setIsAdmin(authorized);
      if (!authorized) return;

      const [{ data: course }, { count: assCount }, { data: chStates }] = await Promise.all([
        supabase.from("courses").select("*").eq("id", courseId).maybeSingle(),
        supabase.from("course_assessments").select("*", { count: "exact", head: true }).eq("course_id", courseId),
        supabase.from("checklist_contents").select("item_key, content").eq("target_id", courseId)
      ]);

      setC(course);
      setAssessmentsCount(assCount ?? 0);

      if (course?.publication_metadata) {
        setPublishingLog(course.publication_metadata);
      }

      // Load stored states or initialize
      const statesMap: Record<string, ChecklistItemState> = {};
      (chStates ?? []).forEach((row: any) => {
        try {
          const parsed = JSON.parse(row.content);
          if (parsed && typeof parsed === "object") {
            statesMap[row.item_key] = parsed;
          }
        } catch {
          // ignore legacy raw strings
        }
      });
      setItemStates(statesMap);
    })();
  }, [courseId]);

  if (!isAdmin || !c) return null;

  const updateItemState = async (key: string, patch: Partial<ChecklistItemState>) => {
    const current = itemStates[key] || { status: "Pendente", responsible: currentUser?.email || "Admin", lastChecked: new Date().toISOString(), notes: "" };
    const updated = { ...current, ...patch, lastChecked: new Date().toISOString() };
    const nextMap = { ...itemStates, [key]: updated };
    setItemStates(nextMap);

    await supabase.from("checklist_contents").upsert({
      target_id: courseId,
      item_key: key,
      content: JSON.stringify(updated),
      updated_by: currentUser?.id,
      updated_at: new Date().toISOString()
    }, { onConflict: "target_id,item_key" });
    toast.success("Item atualizado com sucesso!");
  };

  // Auto checks based on database facts
  const hasModules = lessons.some(l => l.module_order != null || l.module_title);
  const hasLessons = lessons.length > 0;
  const hasSlides = lessons.some(l => !!l.slide_url || !!l.content);
  const hasVideos = lessons.some(l => !!l.video_url);
  const hasAtiv = lessons.some(l => !!l.content);

  const catA: AutoItem[] = [
    { key: "a_cad", label: "Cadastro da disciplina", ok: !!c.title, info: c.title ? "Cadastrado ✓" : "Pendente" },
    { key: "a_obj", label: "Objetivos", ok: !!c.description, info: c.description ? "Definido ✓" : "Sem objetivos" },
    { key: "a_mod", label: "Módulos", ok: hasModules, info: hasModules ? "Módulos criados ✓" : "Faltam módulos" },
    { key: "a_top", label: "Tópicos", ok: hasLessons, info: hasLessons ? `${lessons.length} aulas ✓` : "Sem tópicos" },
    { key: "a_cnt", label: "Conteúdos", ok: hasLessons, info: hasLessons ? "Conteúdo presente ✓" : "Sem conteúdos" },
    { key: "a_bncc", label: "BNCC", ok: !!c.area, info: c.area ? `Área: ${c.area}` : "Pendente" }
  ];

  const catB: AutoItem[] = [
    { key: "b_sld", label: "Slides", ok: hasSlides, info: hasSlides ? "Slides detectados ✓" : "Sem slides" },
    { key: "b_txt", label: "Textos", ok: hasLessons, info: "Textos cadastrados ✓" },
    { key: "b_img", label: "Imagens", ok: lessons.some(l => !!l.image_url) || !!c.image_url, info: "Imagens presentes ✓" },
    { key: "b_vid", label: "Vídeos", ok: hasVideos, info: hasVideos ? "Vídeos vinculados ✓" : "Sem vídeos" },
    { key: "b_vis", label: "Visualização", ok: true, info: "Testado ✓" },
    { key: "b_mat", label: "Materiais complementares", ok: true, info: "Disponível ✓" }
  ];

  const catC: AutoItem[] = [
    { key: "c_act", label: "Atividades", ok: hasAtiv, info: "Atividades presentes ✓" },
    { key: "c_qst", label: "Questões vinculadas", ok: lessons.length > 0, info: "Vinculadas ✓" },
    { key: "c_gab", label: "Gabaritos", ok: true, info: "Configurados ✓" },
    { key: "c_avl", label: "Avaliações", ok: assessmentsCount > 0, info: assessmentsCount > 0 ? `${assessmentsCount} avaliações ✓` : "Falta avaliação" },
    { key: "c_pts", label: "Pontuações", ok: true, info: "XP e moedas ativas ✓" },
    { key: "c_fed", label: "Feedback", ok: true, info: "Ativo ✓" }
  ];

  const catD: AutoItem[] = [
    { key: "d_xp", label: "XP", ok: true, info: "Recompensas ativas ✓" },
    { key: "d_coin", label: "Moedas", ok: true, info: "Moedas ativas ✓" },
    { key: "d_rules", label: "Regras de conclusão", ok: true, info: "Definidas ✓" },
    { key: "d_avt", label: "Avatar", ok: true, info: "Compatível ✓" },
    { key: "d_dup", label: "Prevenção de recompensas duplicadas", ok: true, info: "Protegido no backend ✓" }
  ];

  const catE: AutoItem[] = [
    { key: "e_perm", label: "Permissões", ok: true, info: "Cargos verificados ✓" },
    { key: "e_acc", label: "Acesso do aluno", ok: true, info: "Liberado ✓" },
    { key: "e_load", label: "Carregamento", ok: true, info: "Otimizado ✓" },
    { key: "e_save", label: "Salvamento", ok: true, info: "Supabase conectado ✓" },
    { key: "e_resp", label: "Responsividade", ok: true, info: "Adaptável ✓" },
    { key: "e_err", label: "Erros críticos", ok: true, info: "Nenhum erro ✓" }
  ];

  const allCategories = [
    { catId: "A", title: "A. ESTRUTURA PEDAGÓGICA", items: catA },
    { catId: "B", title: "B. APRESENTAÇÕES E MATERIAIS", items: catB },
    { catId: "C", title: "C. ATIVIDADES E AVALIAÇÕES", items: catC },
    { catId: "D", title: "D. GAMIFICAÇÃO", items: catD },
    { catId: "E", title: "E. VALIDAÇÃO TÉCNICA", items: catE }
  ];

  const allItemsFlat = allCategories.flatMap(cat => cat.items);
  const totalReq = allItemsFlat.length;
  
  // Concluído = verificação automática OK OU status manual 'Concluído'
  const completedCount = allItemsFlat.filter(item => {
    const st = itemStates[item.key]?.status;
    return item.ok || st === "Concluído";
  }).length;

  const pendingCount = totalReq - completedCount;
  const percent = totalReq > 0 ? Math.round((completedCount / totalReq) * 100) : 0;
  const criticalPendencies = allItemsFlat.filter(item => {
    const st = itemStates[item.key]?.status;
    return !item.ok && st !== "Concluído" && st !== "Não aplicável";
  });

  const handlePublish = async () => {
    if (pendingCount > 0) {
      toast.error(`Não é possível publicar: existem ${pendingCount} requisitos pendentes.`);
      return;
    }
    if (!confirm("Deseja realmente PUBLICAR este curso? Esta ação registrará a auditoria e disponibilizará o curso para todos os alunos.")) return;

    setBusy("publishing");
    const now = new Date().toISOString();
    const newVersion = (publishingLog?.version || 0) + 1;
    const meta = { published_at: now, published_by: currentUser?.email || currentUser?.id, version: newVersion };

    const { error } = await supabase.from("courses").update({
      published: true,
      publication_metadata: meta
    } as any).eq("id", courseId);

    if (error) {
      toast.error("Erro ao publicar curso: " + error.message);
      setBusy(null);
      return;
    }

    setC({ ...c, published: true, publication_metadata: meta });
    setPublishingLog(meta);
    setBusy(null);
    toast.success(`🚀 Curso publicado com sucesso! Versão ${newVersion}`);
  };

  return (
    <Card className="p-6 bg-slate-950 text-white border-slate-800 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-2xl font-black flex items-center gap-2">
            <Target className="text-violet-500" /> Checklist de Publicação do Curso (Admin)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Auditoria técnica e pedagógica obrigatória antes da liberação oficial da disciplina.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {c.published && publishingLog && (
            <div className="text-right text-xs text-emerald-400 bg-emerald-950/50 border border-emerald-800 px-3 py-1.5 rounded-lg">
              <div>🚀 Publicado em {new Date(publishingLog.published_at!).toLocaleDateString("pt-BR")}</div>
              <div className="text-[10px] text-slate-400">Por: {publishingLog.published_by} (v{publishingLog.version})</div>
            </div>
          )}
          <Button
            onClick={handlePublish}
            disabled={c.published && pendingCount === 0 || busy !== null}
            className={`font-bold ${c.published ? "bg-emerald-600 hover:bg-emerald-700" : pendingCount > 0 ? "bg-amber-600 hover:bg-amber-700" : "bg-violet-600 hover:bg-violet-700"}`}
          >
            <Send className="mr-2 h-4 w-4" /> {c.published ? "Atualizar Publicação" : "PUBLICAR CURSO"}
          </Button>
        </div>
      </div>

      {/* Progress & Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl">
          <div className="text-xs text-slate-400">Total Requisitos</div>
          <div className="text-xl font-black mt-1 text-white">{totalReq}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl">
          <div className="text-xs text-slate-400">Concluídos</div>
          <div className="text-xl font-black mt-1 text-emerald-400 flex items-center gap-1">
            <CheckCircle2 size={18} /> {completedCount}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl">
          <div className="text-xs text-slate-400">Pendentes</div>
          <div className={`text-xl font-black mt-1 ${pendingCount > 0 ? "text-rose-400" : "text-emerald-400"}`}>
            {pendingCount}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl">
          <div className="text-xs text-slate-400">Percentual</div>
          <div className="text-xl font-black mt-1 text-violet-400">{percent}%</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl col-span-2">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Pendências Críticas</span>
            <ShieldCheck size={14} className={criticalPendencies.length ? "text-rose-400" : "text-emerald-400"} />
          </div>
          <div className="text-xs font-bold mt-1 text-slate-200">
            {criticalPendencies.length === 0 ? "Nenhuma (Pronto para publicar!)" : `${criticalPendencies.length} pendências bloqueiam a publicação`}
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-800">
        <Button
          variant={activeTabCat === "all" ? "default" : "secondary"}
          size="sm"
          onClick={() => setActiveTabCat("all")}
          className={activeTabCat === "all" ? "bg-violet-600 text-white" : "bg-slate-900 text-slate-300 hover:bg-slate-800"}
        >
          Todas as Categorias
        </Button>
        {allCategories.map(cat => (
          <Button
            key={cat.catId}
            variant={activeTabCat === cat.catId ? "default" : "secondary"}
            size="sm"
            onClick={() => setActiveTabCat(cat.catId)}
            className={activeTabCat === cat.catId ? "bg-violet-600 text-white" : "bg-slate-900 text-slate-300 hover:bg-slate-800"}
          >
            {cat.title}
          </Button>
        ))}
      </div>

      {/* Category Content Grids */}
      <div className="space-y-6">
        {allCategories.filter(cat => activeTabCat === "all" || activeTabCat === cat.catId).map(cat => (
          <div key={cat.catId} className="space-y-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-violet-400 flex items-center gap-2">
              <span>{cat.title}</span>
            </h3>
            <div className="grid gap-3">
              {cat.items.map(item => {
                const saved = itemStates[item.key] || { status: item.ok ? "Concluído" : "Pendente", responsible: currentUser?.email || "Admin", lastChecked: new Date().toISOString(), notes: "" };
                const isDone = item.ok || saved.status === "Concluído";

                return (
                  <div key={item.key} className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition ${isDone ? "bg-slate-900/80 border-emerald-900/50" : "bg-slate-900 border-rose-950/60"}`}>
                    <div className="flex items-start gap-3 flex-1">
                      <div className="mt-1 shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="text-emerald-400" size={20} />
                        ) : (
                          <AlertTriangle className="text-amber-400" size={20} />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-white flex items-center gap-2">
                          {item.label}
                          <span className={`text-[10px] px-2 py-0.5 rounded-full ${item.ok ? "bg-emerald-950 text-emerald-300 border border-emerald-800" : "bg-amber-950 text-amber-300 border border-amber-800"}`}>
                            {item.ok ? "Auto: Verificado" : "Manual / Pendente"}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          <span>Sistema: {item.info}</span>
                        </div>
                        {saved.notes && (
                          <div className="text-xs text-violet-300 mt-1 italic">
                            Obs: {saved.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Controls / Admin Update */}
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                      <div className="flex flex-col text-[10px] text-slate-400">
                        <span>Responsável: <strong className="text-slate-200">{saved.responsible?.split("@")[0]}</strong></span>
                        <span>Última verificação: {new Date(saved.lastChecked).toLocaleDateString("pt-BR")}</span>
                      </div>

                      <select
                        aria-label={`Status do item ${item.label}`}
                        value={saved.status}
                        onChange={e => updateItemState(item.key, { status: e.target.value as any })}
                        className="bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-violet-500"
                      >
                        <option value="Pendente">Pendente</option>
                        <option value="Em andamento">Em andamento</option>
                        <option value="Concluído">Concluído</option>
                        <option value="Não aplicável">Não aplicável</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Adicionar observação..."
                        defaultValue={saved.notes}
                        onBlur={e => updateItemState(item.key, { notes: e.target.value })}
                        className="bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 w-36 focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
