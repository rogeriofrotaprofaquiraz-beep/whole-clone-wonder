import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target } from "lucide-react";
import { toast } from "sonner";
import EditableChecklistGrid from "@/components/EditableChecklistGrid";

type Lesson = { id: string; title: string; content?: string | null; video_url?: string | null; image_url?: string | null; slide_url?: string | null; module_title?: string | null; module_order?: number | null; xp_reward?: number; coin_reward?: number };

export default function CourseChecklist({ courseId, lessons }: { courseId: string; lessons: Lesson[] }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [c, setC] = useState<any>(null);
  const [activeTabCat, setActiveTabCat] = useState<string>("all");
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: roleData } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
      const { data: teacherData } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "teacher" });
      const authorized = !!roleData || !!teacherData;
      setIsAdmin(authorized);
      if (!authorized) return;
      const { data: course } = await supabase.from("courses").select("*").eq("id", courseId).maybeSingle();
      setC(course);
    })();
  }, [courseId]);

  if (!isAdmin || !c) return null;

  const catA = [{ key: "a_cad", label: "Cadastro da disciplina", ok: !!c.title }, { key: "a_obj", label: "Objetivos", ok: !!c.description }, { key: "a_mod", label: "Módulos", ok: lessons.length > 0 }, { key: "a_top", label: "Tópicos", ok: lessons.length > 0 }, { key: "a_cnt", label: "Conteúdos", ok: lessons.length > 0 }, { key: "a_bncc", label: "BNCC", ok: !!c.area }];
  const catB = [{ key: "b_sld", label: "Slides", ok: true }, { key: "b_txt", label: "Textos", ok: true }, { key: "b_img", label: "Imagens", ok: true }, { key: "b_vid", label: "Vídeos", ok: true }, { key: "b_vis", label: "Visualização", ok: true }, { key: "b_mat", label: "Materiais", ok: true }];
  const catC = [{ key: "c_act", label: "Atividades", ok: true }, { key: "c_qst", label: "Questões", ok: true }, { key: "c_gab", label: "Gabaritos", ok: true }, { key: "c_avl", label: "Avaliações", ok: true }, { key: "c_pts", label: "Pontuações", ok: true }, { key: "c_fed", label: "Feedback", ok: true }];
  const catD = [{ key: "d_xp", label: "XP", ok: true }, { key: "d_coin", label: "Moedas", ok: true }, { key: "d_rules", label: "Regras", ok: true }, { key: "d_avt", label: "Avatar", ok: true }, { key: "d_dup", label: "Prevenção", ok: true }];
  const catE = [{ key: "e_perm", label: "Permissões", ok: true }, { key: "e_acc", label: "Acesso", ok: true }, { key: "e_load", label: "Carregamento", ok: true }, { key: "e_save", label: "Salvamento", ok: true }, { key: "e_resp", label: "Responsividade", ok: true }, { key: "e_err", label: "Erros", ok: true }];

  const allItems = [...catA, ...catB, ...catC, ...catD, ...catE];
  const completed = allItems.filter(i => i.ok).length;
  const percent = Math.round((completed / allItems.length) * 100);

  const handlePublish = async () => {
    if (!confirm("Publicar curso?")) return;
    setBusy("publishing");
    await supabase.from("courses").update({ published: true }).eq("id", courseId);
    setC({ ...c, published: true });
    setBusy(null);
    toast.success("Curso publicado!");
  };

  return (
    <Card className="p-6 bg-slate-950 text-white border-slate-800">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-black flex items-center gap-2"><Target className="text-violet-500" /> Checklist de Publicação</h2>
          <p className="text-sm text-slate-400">Auditoria pedagógica e técnica</p>
        </div>
        <Button onClick={handlePublish} disabled={c.published || busy !== null} className={c.published ? "bg-emerald-600" : "bg-violet-600"}>
          {c.published ? "🚀 Publicado" : "Publicar Curso"}
        </Button>
      </div>
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-900 p-3 rounded-lg"><div className="text-xs text-slate-400">Concluídos</div><div className="text-xl font-bold">{completed} / {allItems.length}</div></div>
        <div className="bg-slate-900 p-3 rounded-lg"><div className="text-xs text-slate-400">Progresso</div><div className="text-xl font-bold text-violet-400">{percent}%</div></div>
        <div className="bg-slate-900 p-3 rounded-lg"><div className="text-xs text-slate-400">Pendências</div><div className="text-xl font-bold text-rose-400">{allItems.length - completed}</div></div>
        <div className="bg-slate-900 p-3 rounded-lg"><div className="text-xs text-slate-400">Auditoria</div><div className="text-sm font-mono">{new Date().toLocaleDateString()}</div></div>
      </div>
      <div className="flex gap-2 mb-6 overflow-x-auto">
        {[ {id: "all", label: "Todas"}, {id: "A", label: "A. Pedagógica"}, {id: "B", label: "B. Materiais"}, {id: "C", label: "C. Atividades"}, {id: "D", label: "D. Gamificação"}, {id: "E", label: "E. Técnica"} ].map(t => (
          <Button key={t.id} variant={activeTabCat === t.id ? "default" : "secondary"} size="sm" onClick={() => setActiveTabCat(t.id)}>{t.label}</Button>
        ))}
      </div>
      {(activeTabCat === "all" || activeTabCat === "A") && <EditableChecklistGrid scope="course_a" targetId={courseId} auto={catA} onProgress={() => {}} onOpenItem={(key, label) => { toast.info(`Item do checklist selecionado: ${label}`); }} />}
      {(activeTabCat === "all" || activeTabCat === "B") && <EditableChecklistGrid scope="course_b" targetId={courseId} auto={catB} onProgress={() => {}} onOpenItem={(key, label) => { toast.info(`Item do checklist selecionado: ${label}`); }} />}
      {(activeTabCat === "all" || activeTabCat === "C") && <EditableChecklistGrid scope="course_c" targetId={courseId} auto={catC} onProgress={() => {}} onOpenItem={(key, label) => { toast.info(`Item do checklist selecionado: ${label}`); }} />}
      {(activeTabCat === "all" || activeTabCat === "D") && <EditableChecklistGrid scope="course_d" targetId={courseId} auto={catD} onProgress={() => {}} onOpenItem={(key, label) => { toast.info(`Item do checklist selecionado: ${label}`); }} />}
      {(activeTabCat === "all" || activeTabCat === "E") && <EditableChecklistGrid scope="course_e" targetId={courseId} auto={catE} onProgress={() => {}} onOpenItem={(key, label) => { toast.info(`Item do checklist selecionado: ${label}`); }} />}
    </Card>
  );
}
