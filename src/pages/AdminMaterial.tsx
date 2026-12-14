import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ArrowLeft, Shield, Loader2, Search, BookOpen, Users, CheckCircle2,
  Eye, EyeOff, Pencil, Save, Coins, Zap, Lock, Plus, Trash2, FileUp,
  Image as ImageIcon, FileText, ClipboardCheck, X,
} from "lucide-react";
import { toast } from "sonner";
import { AREAS, areaMeta } from "@/lib/aula";
import { parseBulkQuestions } from "@/lib/parseBulkQuestions";
import TopicFieldsDialog from "@/components/aula/TopicFieldsDialog";
import SubtopicsDialog from "@/components/aula/SubtopicsDialog";
import { CourseQuestionBank } from "@/components/game/CourseQuestionBank";
import { QUIMICA_GERAL_2027 } from "@/lib/quimicaGeral2027";
import quimicaGeral2027Text from "../../docs/QUIMICA_GERAL_2027_CONTEUDOS_COMPLETOS.md?raw";

type Course = {
  id: string; title: string; description: string | null;
  area: string; level: string; published: boolean; edit_complete?: boolean; reviewed?: boolean; created_at: string;
  updated_at?: string | null;
  image_url?: string | null; slide_url?: string | null;
  hours?: number; discipline_key?: string | null;
};
type CourseForm = { id?: string; title: string; description: string; area: string; level: string; hours: number };

const fmtDT = (s?: string | null) => {
  if (!s) return "—";
  try { return new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }); } catch { return "—"; }
};
type Lesson = {
  id: string; course_id: string; title: string; content: string | null;
  video_url: string | null; order_index: number; xp_reward: number; coin_reward: number;
  image_url?: string | null; slide_url?: string | null;
  module_title?: string | null; module_order?: number | null; lesson_order?: number | null;
};
type Question = {
  q: string; options: string[]; correct: number;
  context?: string; image_url?: string; explanation?: string;
};
type Assessment = {
  id: string; course_id: string; title: string;
  passing_score: number; questions: Question[];
};

const SIGNED_URL_TTL = 60 * 60 * 24 * 365; // 1 ano

async function uploadCourseFile(file: File, courseId: string): Promise<string> {
  const ext = file.name.split(".").pop() || "bin";
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const path = `${courseId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
  const { error } = await supabase.storage
    .from("course-materials")
    .upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (error) throw error;
  const { data, error: sErr } = await supabase.storage
    .from("course-materials")
    .createSignedUrl(path, SIGNED_URL_TTL);
  if (sErr || !data?.signedUrl) throw sErr ?? new Error("Falha ao gerar URL");
  return data.signedUrl;
}

export default function AdminMaterial() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, Lesson[]>>({});
  const [stats, setStats] = useState<Record<string, { enroll: number; done: number }>>({});
  const [topicMeta, setTopicMeta] = useState<Record<string, { edit_complete: boolean; reviewed: boolean; published: boolean; updated_at?: string | null }>>({});
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Lesson | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const [assessmentCourse, setAssessmentCourse] = useState<Course | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [savingAssessment, setSavingAssessment] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setChecking(false); return; }
      const { data } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      setIsAdmin(!!data);
      setChecking(false);
    })();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    const { data: cs } = await supabase
      .from("courses")
      .select("id,title,description,area,level,published,edit_complete,reviewed,created_at,updated_at,image_url,slide_url,hours,discipline_key")
      .order("title", { ascending: true });
    const list = (cs ?? []) as Course[];
    setCourses(list);

    if (list.length) {
      const ids = list.map(c => c.id);
      const { data: ls } = await supabase
        .from("course_lessons").select("*").in("course_id", ids).order("order_index");
      const grouped: Record<string, Lesson[]> = {};
      (ls ?? []).forEach((l: any) => { (grouped[l.course_id] ||= []).push(l as Lesson); });
      setLessonsByCourse(grouped);

      const [{ data: en }, { data: dn }] = await Promise.all([
        supabase.from("course_enrollments").select("course_id").in("course_id", ids),
        supabase.from("lesson_completions").select("lesson_id"),
      ]);
      const lessonToCourse: Record<string, string> = {};
      Object.values(grouped).flat().forEach(l => { lessonToCourse[l.id] = l.course_id; });
      const s: Record<string, { enroll: number; done: number }> = {};
      ids.forEach(id => { s[id] = { enroll: 0, done: 0 }; });
      (en ?? []).forEach((e: any) => { s[e.course_id] && s[e.course_id].enroll++; });
      (dn ?? []).forEach((d: any) => {
        const cid = lessonToCourse[d.lesson_id];
        if (cid && s[cid]) s[cid].done++;
      });
      setStats(s);
    }
    // Load topic publication metadata
    const { data: tos } = await supabase
      .from("topic_overrides")
      .select("slug,edit_complete,reviewed,published,updated_at");
    const tm: Record<string, { edit_complete: boolean; reviewed: boolean; published: boolean; updated_at?: string | null }> = {};
    (tos ?? []).forEach((t: any) => {
      tm[t.slug] = {
        edit_complete: !!t.edit_complete,
        reviewed: !!t.reviewed,
        published: !!t.published,
        updated_at: t.updated_at ?? null,
      };
    });
    setTopicMeta(tm);
    setLoading(false);
  };

  const toggleTopicFlag = async (
    topicSlug: string,
    title: string,
    lessonTitle: string,
    flag: "edit_complete" | "reviewed" | "published",
  ) => {
    const cur = topicMeta[topicSlug] || { edit_complete: false, reviewed: false, published: false };
    const next = !cur[flag];
    if (flag === "published" && next && (!cur.edit_complete || !cur.reviewed)) {
      toast.error("Marque 'Edição completa' e 'Revisado' antes de publicar");
      return;
    }
    const patch: any = { slug: topicSlug, title, lesson: lessonTitle, [flag]: next };
    // If unchecking a prior step, cascade unpublish
    if (!next && flag !== "published" && cur.published) patch.published = false;
    if (!next && flag === "edit_complete" && cur.reviewed) patch.reviewed = false;
    const { error } = await supabase
      .from("topic_overrides")
      .upsert(patch, { onConflict: "slug" });
    if (error) { toast.error(error.message); return; }
    setTopicMeta(prev => ({
      ...prev,
      [topicSlug]: { ...cur, ...patch, edit_complete: patch.edit_complete ?? cur.edit_complete, reviewed: patch.reviewed ?? cur.reviewed, published: patch.published ?? cur.published },
    }));
  };


  useEffect(() => { if (isAdmin) loadAll(); }, [isAdmin]);

  const togglePublished = async (c: Course) => {
    const next = !c.published;
    if (next && (!c.edit_complete || !c.reviewed)) {
      toast.error("Marque 'Edição completa' e 'Revisado' antes de publicar");
      return;
    }
    const { error } = await supabase.from("courses").update({ published: next }).eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    setCourses(prev => prev.map(x => x.id === c.id ? { ...x, published: next } : x));
    toast.success(next ? "Curso publicado para alunos" : "Curso ocultado dos alunos");
  };

  const toggleFlag = async (c: Course, flag: "edit_complete" | "reviewed") => {
    const next = !c[flag];
    const patch: any = { [flag]: next };
    // Se desmarcar edição/revisão, despublica automaticamente
    if (!next && c.published) patch.published = false;
    const { error } = await supabase.from("courses").update(patch).eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    setCourses(prev => prev.map(x => x.id === c.id ? { ...x, ...patch } : x));
    toast.success(next ? "Etapa confirmada" : "Etapa desmarcada");
  };

  const [courseForm, setCourseForm] = useState<CourseForm | null>(null);
  const [savingCourse, setSavingCourse] = useState(false);
  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  const saveCourse = async () => {
    if (!courseForm) return;
    const title = courseForm.title.trim();
    if (!title) { toast.error("Digite o nome da disciplina"); return; }
    setSavingCourse(true);
    const payload = {
      title, description: courseForm.description.trim() || null, area: courseForm.area,
      level: courseForm.level, hours: courseForm.hours || 40,
    };
    let error: { message: string } | null = null;
    if (courseForm.id) {
      ({ error } = await supabase.from("courses").update(payload).eq("id", courseForm.id));
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      ({ error } = await supabase.from("courses").insert({ ...payload, author_id: user?.id, published: false }));
    }
    setSavingCourse(false);
    if (error) { toast.error(error.message); return; }
    toast.success(courseForm.id ? "Disciplina atualizada nos dois painéis" : "Disciplina criada nos dois painéis (oculta para alunos)");
    setCourseForm(null);
    loadAll();
  };

  const removeCourse = async () => {
    if (!deletingCourse) return;
    setSavingCourse(true);
    const { error } = await supabase.from("courses").delete().eq("id", deletingCourse.id);
    setSavingCourse(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Disciplina excluída dos dois painéis");
    setDeletingCourse(null); setDeleteConfirm("");
    loadAll();
  };

  const previewAsStudent = (c: Course) => {
    navigate(`/cursos/${c.id}?back=${encodeURIComponent("/admin/material")}&preview=edit`);
  };

  const setCourseMedia = async (c: Course, patch: Partial<Course>) => {
    const { error } = await supabase.from("courses").update(patch).eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    setCourses(prev => prev.map(x => x.id === c.id ? { ...x, ...patch } : x));
    toast.success("Curso atualizado");
  };

  const uploadCourseMedia = async (c: Course, file: File | null, kind: "image" | "slide") => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadCourseFile(file, c.id);
      await setCourseMedia(c, kind === "image" ? { image_url: url } : { slide_url: url });
    } catch (e: any) {
      toast.error(e?.message ?? "Falha no upload");
    } finally {
      setUploading(false);
    }
  };

  const readCurricularTopic = (moduleOrder: number, topicOrder: number, title: string) => {
    const heading = `### ${moduleOrder}.${topicOrder} ${title}`;
    const start = quimicaGeral2027Text.indexOf(heading);
    if (start < 0) return { subjects: "", studyText: "" };
    const nextTopic = quimicaGeral2027Text.indexOf("\\n### ", start + heading.length);
    const nextModule = quimicaGeral2027Text.indexOf("\\n## MÓDULO ", start + heading.length);
    const ends = [nextTopic, nextModule].filter(index => index >= 0);
    const block = quimicaGeral2027Text.slice(start, ends.length ? Math.min(...ends) : undefined);
    const match = block.match(/\\*\\*Assuntos a abordar\\*\\*\\s*([\\s\\S]*?)\\*\\*Conteúdo de estudo\\*\\*\\s*([\\s\\S]*?)(?=\\n### |\\n## MÓDULO |$)/);
    return { subjects: match?.[1]?.trim() ?? "", studyText: match?.[2]?.trim() ?? "" };
  };

  // Monta a matriz curricular sem apagar módulos preenchidos ou recriar o curso.
  const mountQuimicaGeral2027 = async (course: Course) => {
    if (!/qu[ií]mica geral 2027/i.test(course.title)) return;
    const existing = lessonsByCourse[course.id] || [];
    const hasContent = existing.some(lesson => !!lesson.content?.trim() && !/^novo m[oó]dulo/i.test(lesson.title));
    if (hasContent && !confirm("Há módulos com conteúdo neste curso. A montagem acrescentará apenas os módulos curriculares ausentes e não substituirá o conteúdo existente. Continuar?")) return;
    if (!confirm("Montar os 14 módulos e 42 tópicos de Química Geral 2027? Os módulos existentes serão preservados; um módulo vazio chamado 'Novo módulo 1' poderá ser reaproveitado.")) return;
    setSaving(true);
    try {
      const ordered = [...existing].sort((a, b) => a.order_index - b.order_index);
      const placeholder = ordered.find(lesson => /^novo m[oó]dulo 1$/i.test(lesson.title.trim()) && !lesson.content?.trim());
      const created: Lesson[] = [];
      for (const module of QUIMICA_GERAL_2027) {
        const moduleTitle = `Módulo ${String(module.order).padStart(2, "0")} — ${module.title}`;
        const body = [
          module.objective,
          "",
          "TÓPICOS DE ESTUDO",
          ...module.topics.map((topic, index) => `- ${index + 1}. ${topic.title}`),
          "",
          `AVALIAÇÃO DO MÓDULO: ${module.assessment}`,
          "",
          `MATERIAIS COMPLEMENTARES: ${module.complementaryMaterial.join("; ")}`,
          ...(module.order === 14 ? ["", "BIBLIOGRAFIA GERAL", "Brown, T. L. et al. Química: a ciência central.", "Atkins, P.; Jones, L. Princípios de Química.", "OpenStax. Chemistry 2e. https://openstax.org/details/books/chemistry-2e", "IUPAC. Compendium of Chemical Terminology (Gold Book). https://goldbook.iupac.org/", "Brasil. Ministério da Educação. Base Nacional Comum Curricular."] : []),
        ].join("\\n");
        const reusable = module.order === 1 ? placeholder : undefined;
        if (reusable) {
          const { data, error } = await supabase.from("course_lessons").update({
            title: moduleTitle, content: body, order_index: 1, xp_reward: reusable.xp_reward || 10, coin_reward: reusable.coin_reward || 5,
          }).eq("id", reusable.id).select().single();
          if (error) throw error;
          created.push(data as Lesson);
        } else {
          const exact = existing.find(lesson => lesson.title.trim().toLowerCase() === moduleTitle.toLowerCase())
            || created.find(lesson => lesson.title.trim().toLowerCase() === moduleTitle.toLowerCase());
          if (exact) { created.push(exact); }
          else {
          const { data, error } = await supabase.from("course_lessons").insert({
            course_id: course.id, title: moduleTitle, content: body,
            order_index: module.order, xp_reward: 10, coin_reward: 5,
          }).select().single();
          if (error) throw error;
          created.push(data as Lesson);
          }
        }
        for (const topic of module.topics) {
          const slug = topicSlug(topic.title);
          const topicOrder = module.topics.findIndex(item => item.id === topic.id) + 1;
          const curricularText = readCurricularTopic(module.order, topicOrder, topic.title);
          const subtopics = [
            { id: `${topic.id}-assuntos`, title: "Assuntos a abordar", content: curricularText.subjects || "Assuntos definidos no planejamento pedagógico.", children: [] },
            { id: `${topic.id}-conteudo`, title: "Conteúdo de estudo", content: curricularText.studyText || topic.objective, children: [] },
            { id: `${topic.id}-objetivo`, title: "Objetivo de aprendizagem", content: topic.objective, children: [] },
            { id: `${topic.id}-curiosidade`, title: "Curiosidade científica", content: topic.curiosity, children: [] },
            { id: `${topic.id}-cotidiano`, title: "Química no cotidiano", content: topic.everydayApplication, children: [] },
            { id: `${topic.id}-atividade`, title: "Atividade proposta", content: topic.activity, children: [] },
          ];
          const { data: existingTopic, error: lookupError } = await supabase
            .from("topic_overrides").select("slug").eq("slug", slug).maybeSingle();
          if (lookupError) throw lookupError;
          // Nunca substitui conteúdo editorial já existente para o mesmo tópico.
          if (!existingTopic) {
            const { error: topicError } = await supabase.from("topic_overrides").insert({
              slug, title: topic.title, lesson: moduleTitle, subtopics,
            } as any);
            if (topicError) throw topicError;
          }
        }
      }
      await loadAll();
      toast.success("Estrutura curricular montada: 14 módulos, 42 tópicos e bibliografia geral. Revise os conteúdos antes de marcar como revisado ou publicar.");
    } catch (error: any) {
      toast.error(error?.message || "Não foi possível concluir a montagem. Nenhum conteúdo existente foi removido.");
    } finally {
      setSaving(false);
    }
  };

  const addLesson = async (courseId: string) => {
    const existing = lessonsByCourse[courseId] || [];
    const nextOrder = existing.length ? Math.max(...existing.map(l => l.order_index)) + 1 : 1;
    const { data, error } = await supabase.from("course_lessons").insert({
      course_id: courseId, title: `Novo módulo ${nextOrder}`, content: "",
      order_index: nextOrder, xp_reward: 10, coin_reward: 5,
    }).select().single();
    if (error) { toast.error(error.message); return; }
    setLessonsByCourse(prev => ({
      ...prev, [courseId]: [...(prev[courseId] || []), data as Lesson],
    }));
    setEditing(data as Lesson);
  };

  const deleteLesson = async (lesson: Lesson) => {
    if (!confirm(`Excluir o módulo "${lesson.title}"?`)) return;
    const { error } = await supabase.from("course_lessons").delete().eq("id", lesson.id);
    if (error) { toast.error(error.message); return; }
    setLessonsByCourse(prev => ({
      ...prev, [lesson.course_id]: (prev[lesson.course_id] || []).filter(l => l.id !== lesson.id),
    }));
    toast.success("Módulo excluído");
  };

  // ===== Tópicos (linhas com marcador no conteúdo da aula) =====
  const topicSlug = (s: string) => s.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "").slice(0, 80);

  const writeLessonContent = async (lesson: Lesson, content: string) => {
    const { error } = await supabase.from("course_lessons").update({ content }).eq("id", lesson.id);
    if (error) { toast.error(error.message); return false; }
    setLessonsByCourse(prev => ({
      ...prev, [lesson.course_id]: (prev[lesson.course_id] || []).map(l => l.id === lesson.id ? { ...l, content } : l),
    }));
    return true;
  };

  const mapTopicLine = (content: string, idx: number, fn: (line: string) => string | null) => {
    let n = -1;
    const out: string[] = [];
    for (const line of content.split("\n")) {
      if (/^\s*[-•*]\s+.+$/.test(line)) {
        n++;
        if (n === idx) { const r = fn(line); if (r !== null) out.push(r); continue; }
      }
      out.push(line);
    }
    return out.join("\n");
  };

  const addTopic = async (lesson: Lesson) => {
    const name = prompt("Nome do novo tópico:")?.trim();
    if (!name) return;
    const cur = lesson.content ?? "";
    if (await writeLessonContent(lesson, (cur.trimEnd() ? cur.trimEnd() + "\n" : "") + `- ${name}`)) toast.success("Tópico adicionado");
  };

  const renameTopic = async (lesson: Lesson, idx: number, oldName: string) => {
    const name = prompt("Novo nome do tópico:", oldName)?.trim();
    if (!name || name === oldName) return;
    const next = mapTopicLine(lesson.content ?? "", idx, line => line.replace(/^(\s*[-•*]\s+).+$/, `$1${name}`));
    if (!(await writeLessonContent(lesson, next))) return;
    const oldS = topicSlug(oldName), newS = topicSlug(name);
    if (oldS !== newS && topicMeta[oldS]) {
      await supabase.from("topic_overrides").update({ slug: newS, title: name } as any).eq("slug", oldS);
      setTopicMeta(prev => { const c = { ...prev, [newS]: prev[oldS] }; delete c[oldS]; return c; });
    }
    toast.success("Tópico renomeado");
  };

  const deleteTopic = async (lesson: Lesson, idx: number, name: string) => {
    if (!confirm(`Excluir o tópico "${name}" desta aula?`)) return;
    if (await writeLessonContent(lesson, mapTopicLine(lesson.content ?? "", idx, () => null))) toast.success("Tópico excluído");
  };

  const [fieldsTopic, setFieldsTopic] = useState<{ slug: string; title: string; lesson: string; courseId: string } | null>(null);
  const [subTopic, setSubTopic] = useState<{ slug: string; title: string; lesson: string; courseId: string; courseTitle: string } | null>(null);

  const saveLesson = async () => {
    if (!editing) return;
    setSaving(true);
    const { error } = await supabase.from("course_lessons").update({
      title: editing.title,
      content: editing.content,
      video_url: editing.video_url,
      xp_reward: editing.xp_reward,
      coin_reward: editing.coin_reward,
      order_index: editing.order_index,
      module_title: editing.module_title ?? null,
      module_order: editing.module_order ?? null,
      lesson_order: editing.lesson_order ?? null,
      image_url: editing.image_url ?? null,
      slide_url: editing.slide_url ?? null,
    }).eq("id", editing.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setLessonsByCourse(prev => {
      const arr = (prev[editing.course_id] || [])
        .map(l => l.id === editing.id ? editing : l)
        .sort((a, b) => a.order_index - b.order_index);
      return { ...prev, [editing.course_id]: arr };
    });
    toast.success("Aula atualizada");
    setEditing(null);
  };

  const insertAtCursor = (snippet: string) => {
    if (!editing) return;
    const ta = contentRef.current;
    const current = editing.content ?? "";
    let next: string;
    if (ta) {
      const s = ta.selectionStart ?? current.length;
      const e = ta.selectionEnd ?? current.length;
      next = current.slice(0, s) + snippet + current.slice(e);
    } else {
      next = current + "\n" + snippet;
    }
    setEditing({ ...editing, content: next });
  };

  const onUploadFile = async (file: File | null, kind: "image" | "file") => {
    if (!file || !editing) return;
    setUploading(true);
    try {
      const url = await uploadCourseFile(file, editing.course_id);
      const snippet = kind === "image"
        ? `\n\n![${file.name}](${url})\n`
        : `\n\n📎 [${file.name}](${url})\n`;
      insertAtCursor(snippet);
      toast.success("Arquivo enviado e link inserido no conteúdo");
    } catch (e: any) {
      toast.error(e?.message ?? "Falha no upload");
    } finally {
      setUploading(false);
    }
  };

  // ================== Assessment editor ==================
  const openAssessment = async (course: Course) => {
    setAssessmentCourse(course);
    const { data } = await supabase
      .from("course_assessments")
      .select("id,course_id,title,passing_score,questions")
      .eq("course_id", course.id)
      .maybeSingle();
    if (data) {
      setAssessment(data as unknown as Assessment);
    } else {
      setAssessment({
        id: "", course_id: course.id, title: `Avaliação — ${course.title}`,
        passing_score: 7, questions: [],
      });
    }
  };

  const addQuestion = () => {
    if (!assessment) return;
    setAssessment({
      ...assessment,
      questions: [...assessment.questions, {
        q: "Nova questão", options: ["Opção A", "Opção B", "Opção C", "Opção D"],
        correct: 0, context: "", image_url: "", explanation: "",
      }],
    });
  };

  const applyBulkPaste = (mode: "append" | "replace") => {
    if (!assessment) return;
    const parsed = parseBulkQuestions(bulkText);
    if (parsed.length === 0) {
      toast.error("Nenhuma questão reconhecida. Verifique o formato.");
      return;
    }
    const asQuestions: Question[] = parsed.map((p) => ({
      q: p.q,
      options: p.options,
      correct: p.correct,
      context: p.context ?? "",
      explanation: p.explanation ?? "",
      image_url: "",
    }));
    const next = mode === "append"
      ? [...assessment.questions, ...asQuestions]
      : asQuestions;
    setAssessment({ ...assessment, questions: next });
    toast.success(`${parsed.length} questão(ões) importada(s)`);
    setBulkOpen(false);
    setBulkText("");
  };


  const updateQuestion = (i: number, patch: Partial<Question>) => {
    if (!assessment) return;
    const qs = assessment.questions.slice();
    qs[i] = { ...qs[i], ...patch };
    setAssessment({ ...assessment, questions: qs });
  };

  const deleteQuestion = (i: number) => {
    if (!assessment) return;
    if (!confirm("Excluir esta questão?")) return;
    setAssessment({ ...assessment, questions: assessment.questions.filter((_, k) => k !== i) });
  };

  const uploadQuestionImage = async (i: number, file: File | null) => {
    if (!file || !assessment) return;
    setUploading(true);
    try {
      const url = await uploadCourseFile(file, assessment.course_id);
      updateQuestion(i, { image_url: url });
      toast.success("Imagem anexada à questão");
    } catch (e: any) {
      toast.error(e?.message ?? "Falha no upload");
    } finally {
      setUploading(false);
    }
  };

  const saveAssessment = async () => {
    if (!assessment) return;
    setSavingAssessment(true);
    const payload = {
      course_id: assessment.course_id,
      title: assessment.title,
      passing_score: assessment.passing_score,
      questions: assessment.questions as any,
    };
    const { error } = assessment.id
      ? await supabase.from("course_assessments").update(payload).eq("id", assessment.id)
      : await supabase.from("course_assessments").insert(payload);
    setSavingAssessment(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Avaliação salva");
    setAssessment(null);
    setAssessmentCourse(null);
  };

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return courses;
    return courses.filter(c =>
      c.title.toLowerCase().includes(t) ||
      c.description?.toLowerCase().includes(t) ||
      c.area.toLowerCase().includes(t)
    );
  }, [q, courses]);

  const totals = useMemo(() => {
    const totalLessons = Object.values(lessonsByCourse).reduce((a, b) => a + b.length, 0);
    const totalEnroll = Object.values(stats).reduce((a, b) => a + b.enroll, 0);
    return { totalCourses: courses.length, totalLessons, totalEnroll };
  }, [courses, lessonsByCourse, stats]);

  if (checking) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-900"><Loader2 className="animate-spin text-white" size={32} /></div>;
  }
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#4C1D95] to-slate-900 text-white gap-3 p-6">
        <Lock size={48} />
        <h1 className="text-2xl font-black">Área restrita</h1>
        <p className="text-white/80">Este módulo é exclusivo para administradores.</p>
        <Button onClick={() => navigate("/")} variant="secondary">Voltar</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-[#4C1D95] to-slate-900 p-4">
      <div className="max-w-6xl mx-auto py-6">
        <div className="flex items-center justify-between mb-6 text-white">
          <Link to="/" className="inline-flex items-center gap-2 text-white/80 hover:text-white">
            <ArrowLeft size={18} /> Voltar
          </Link>
          <h1 className="text-2xl md:text-3xl font-black flex items-center gap-2">
            <Shield /> Material dos Cursos <Badge className="bg-amber-500 text-black">ADMIN</Badge>
          </h1>
          <div className="w-16" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <Card className="p-4"><div className="text-xs text-slate-500">Cursos</div><div className="text-2xl font-black flex items-center gap-2"><BookOpen size={20} />{totals.totalCourses}</div></Card>
          <Card className="p-4"><div className="text-xs text-slate-500">Aulas</div><div className="text-2xl font-black">{totals.totalLessons}</div></Card>
          <Card className="p-4"><div className="text-xs text-slate-500">Matrículas</div><div className="text-2xl font-black flex items-center gap-2"><Users size={20} />{totals.totalEnroll}</div></Card>
          <Card className="p-4"><div className="text-xs text-slate-500">Publicados</div><div className="text-2xl font-black flex items-center gap-2"><Eye size={20} />{courses.filter(c => c.published).length}</div></Card>
        </div>

        <Card className="p-3 mb-2 flex items-center gap-2">
          <Search size={18} className="text-slate-400" />
          <Input placeholder="Buscar por título, descrição ou área…" value={q} onChange={e => setQ(e.target.value)} className="border-0 focus-visible:ring-0" />
          <Button size="sm" className="shrink-0 bg-[#059669] hover:bg-[#047857]"
            onClick={() => setCourseForm({ title: "", description: "", area: "geral", level: "medio", hours: 40 })}>
            <Plus size={14} className="mr-1" /> Nova disciplina
          </Button>
        </Card>
        <p className="text-xs text-white/80 mb-4">
          As disciplinas daqui são as mesmas do Painel do Professor: incluir, renomear ou excluir aqui também muda lá, e vice-versa.
        </p>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="animate-spin text-white" size={32} /></div>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center text-slate-500">Nenhum curso encontrado.</Card>
        ) : (
          <Accordion type="multiple" className="space-y-3">
            {filtered.map((c) => {
              const m = areaMeta(c.area);
              const ls = lessonsByCourse[c.id] || [];
              const st = stats[c.id] || { enroll: 0, done: 0 };
              return (
                <AccordionItem key={c.id} value={c.id} className="border rounded-xl bg-white overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-2 border-b bg-slate-50">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ background: m.color }}>{m.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-black truncate">{c.title}</div>
                      <div className="flex gap-1 flex-wrap mt-1">
                        <Badge variant="secondary">{m.label}</Badge>
                        <select value={c.level} onClick={(e) => e.stopPropagation()}
                          onChange={async (e) => {
                            const level = e.target.value;
                            const { error } = await supabase.from("courses").update({ level }).eq("id", c.id);
                            if (error) return toast.error(error.message);
                            setCourses(prev => prev.map(x => x.id === c.id ? { ...x, level } : x));
                            toast.success("Nível atualizado");
                          }}
                          className="text-xs border rounded px-1 py-0.5 bg-background">
                          <option value="fundamental">🎒 Fundamental</option>
                          <option value="medio">🎓 Médio</option>
                          <option value="olimpiada">🏅 Olimpíada</option>
                          {!["fundamental","medio","olimpiada"].includes(c.level) && <option value={c.level}>{c.level}</option>}
                        </select>
                        <Badge variant="outline">{ls.length} módulos</Badge>
                        <Badge variant="outline"><Users size={11} className="mr-1" />{st.enroll}</Badge>
                        <Badge variant="outline"><CheckCircle2 size={11} className="mr-1" />{st.done} concluídas</Badge>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        Última atualização: <span className="font-semibold text-slate-700">{fmtDT(c.updated_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <div className="hidden md:flex items-center gap-3 mr-2 text-xs">
                        <label className={`flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded border ${c.edit_complete ? "bg-amber-50 border-amber-300 text-amber-800" : "bg-white border-slate-200 text-slate-600"}`}>
                          <input type="checkbox" checked={!!c.edit_complete} onChange={() => toggleFlag(c, "edit_complete")} className="accent-amber-600" />
                          <span className="font-semibold">1. Edição completa</span>
                        </label>
                        <label className={`flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded border ${c.reviewed ? "bg-blue-50 border-blue-300 text-blue-800" : "bg-white border-slate-200 text-slate-600"} ${!c.edit_complete ? "opacity-50 pointer-events-none" : ""}`}>
                          <input type="checkbox" checked={!!c.reviewed} disabled={!c.edit_complete} onChange={() => toggleFlag(c, "reviewed")} className="accent-blue-600" />
                          <span className="font-semibold">2. Revisado</span>
                        </label>
                        <label className={`flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded border ${c.published ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-white border-slate-200 text-slate-600"} ${(!c.edit_complete || !c.reviewed) ? "opacity-50 pointer-events-none" : ""}`}>
                          <input type="checkbox" checked={c.published} disabled={!c.edit_complete || !c.reviewed} onChange={() => togglePublished(c)} className="accent-emerald-600" />
                          <span className="font-semibold">3. Publicar</span>
                        </label>
                      </div>
                      <span className="text-xs text-slate-500 hidden sm:inline md:hidden">{c.published ? "Publicado" : "Oculto"}</span>
                      <Switch className="md:hidden" checked={c.published} onCheckedChange={() => togglePublished(c)} />
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); previewAsStudent(c); }}
                        title="Visualizar como aluno"
                        className={`p-1 rounded hover:bg-slate-200 transition ${c.published ? "text-emerald-600" : "text-slate-400"}`}
                      >
                        {c.published ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                    </div>
                    <AccordionTrigger className="py-2" />
                  </div>
                  <AccordionContent className="p-4">
                    {c.description && <p className="text-sm text-slate-600 mb-3">{c.description}</p>}
                    <div className="mb-4"><CourseQuestionBank courseId={c.id} ownKey={c.discipline_key ?? undefined} /></div>

                    <div className="flex flex-wrap gap-2 mb-3">
                      {c.title.trim().toLowerCase() === "1 química geral 2027" && (
                        <Button size="sm" variant="outline" disabled={saving} onClick={() => mountQuimicaGeral2027(c)}>
                          {saving ? <Loader2 size={14} className="mr-1 animate-spin" /> : <BookOpen size={14} className="mr-1" />}
                          Montar Química Geral 2027
                        </Button>
                      )}
                      <Button size="sm" onClick={() => addLesson(c.id)} className="bg-[#059669] hover:bg-[#047857]">
                        <Plus size={14} className="mr-1" /> Novo módulo
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setCourseForm({
                        id: c.id, title: c.title, description: c.description ?? "", area: c.area, level: c.level, hours: c.hours ?? 40,
                      })}>
                        <Pencil size={14} className="mr-1" /> Editar disciplina
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:text-red-700"
                        onClick={() => { setDeleteConfirm(""); setDeletingCourse(c); }}>
                        <Trash2 size={14} className="mr-1" /> Excluir disciplina
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => openAssessment(c)}>
                        <ClipboardCheck size={14} className="mr-1" /> Editar avaliação
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => previewAsStudent(c)}>
                        <Eye size={14} className="mr-1" /> Visualizar como aluno
                      </Button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 mb-4">
                      <div className="p-3 rounded-lg border border-dashed border-violet-300 bg-violet-50/40">
                        <div className="text-xs font-bold text-[#4C1D95] mb-2 flex items-center gap-1">
                          <ImageIcon size={13} /> Imagem do módulo
                        </div>
                        {c.image_url && (
                          <img src={c.image_url} alt="" className="max-h-32 rounded border mb-2" />
                        )}
                        <div className="flex gap-2 flex-wrap">
                          <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-md bg-white border hover:bg-slate-50">
                            <FileUp size={12} /> {c.image_url ? "Substituir" : "Enviar"}
                            <input type="file" accept="image/*" className="hidden"
                              onChange={e => uploadCourseMedia(c, e.target.files?.[0] ?? null, "image")} />
                          </label>
                          {c.image_url && (
                            <Button size="sm" variant="outline"
                              className="text-red-600 border-red-200"
                              onClick={() => setCourseMedia(c, { image_url: null })}>
                              <Trash2 size={12} className="mr-1" /> Remover
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="p-3 rounded-lg border border-dashed border-violet-300 bg-violet-50/40">
                        <div className="text-xs font-bold text-[#4C1D95] mb-2 flex items-center gap-1">
                          <FileText size={13} /> Slide do módulo (PPT/PDF)
                        </div>
                        {c.slide_url && (
                          <a href={c.slide_url} target="_blank" rel="noopener"
                            className="text-xs text-[#4C1D95] underline block mb-2 truncate">
                            📎 Ver slide atual
                          </a>
                        )}
                        <div className="flex gap-2 flex-wrap">
                          <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-md bg-white border hover:bg-slate-50">
                            <FileUp size={12} /> {c.slide_url ? "Substituir" : "Enviar"}
                            <input type="file"
                              accept=".ppt,.pptx,.pdf,.key,.odp"
                              className="hidden"
                              onChange={e => uploadCourseMedia(c, e.target.files?.[0] ?? null, "slide")} />
                          </label>
                          {c.slide_url && (
                            <Button size="sm" variant="outline"
                              className="text-red-600 border-red-200"
                              onClick={() => setCourseMedia(c, { slide_url: null })}>
                              <Trash2 size={12} className="mr-1" /> Remover
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {ls.length === 0 ? (
                      <p className="text-sm text-slate-500 italic">Nenhum módulo cadastrado.</p>
                    ) : (
                      <div className="space-y-2">
                        {ls.map((l) => (
                          <div key={l.id} className="border rounded-lg p-3 bg-slate-50/60">
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-lg bg-[#4C1D95] text-white font-black flex items-center justify-center shrink-0 text-sm">{l.order_index}</div>
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-sm">{l.title}</div>
                                <div className="flex gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
                                  <span className="inline-flex items-center gap-0.5"><Zap size={11} />{l.xp_reward} XP</span>
                                  <span className="inline-flex items-center gap-0.5"><Coins size={11} />{l.coin_reward} ⚛</span>
                                  {l.video_url && <span>🎬 vídeo</span>}
                                </div>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <Button size="sm" variant="outline" onClick={() => setEditing(l)}>
                                  <Pencil size={13} className="mr-1" /> Editar
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => deleteLesson(l)} aria-label={`Excluir módulo ${l.title}`} title="Excluir módulo"
                                  className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300">
                                  <Trash2 size={13} />
                                </Button>
                              </div>
                            </div>
                            {(() => {
                              const topics = ((l.content ?? "").match(/^\s*[-•*]\s+(.+)$/gm) || [])
                                .map(s => s.replace(/^\s*[-•*]\s+/, "").replace(/\*\*/g, "").trim());
                              const slug = topicSlug;
                              return (
                                <>
                                  {(
                                    <div className="mt-2 p-2 rounded border border-violet-200 bg-violet-50/60">
                                      <div className="flex items-center justify-between mb-1.5 gap-2">
                                        <div className="text-[11px] font-bold text-[#4C1D95] uppercase">
                                          Tópicos desta aula — clique para editar o conteúdo
                                        </div>
                                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => addTopic(l)}>
                                          <Plus size={12} className="mr-1" /> Adicionar tópico
                                        </Button>
                                      </div>
                                      {topics.length === 0 && <p className="text-xs italic text-slate-500">Nenhum tópico ainda.</p>}
                                      <div className="grid gap-1.5">
                                        {topics.map((t, i) => {
                                          const s = slug(t);
                                          const meta = topicMeta[s] || { edit_complete: false, reviewed: false, published: false };
                                          return (
                                            <div key={i} className="flex flex-wrap items-center gap-2 p-1.5 rounded bg-white border border-violet-200">
                                              <Link
                                                to={`/topico/${s}?t=${encodeURIComponent(t)}&lesson=${encodeURIComponent(l.title)}&course=${encodeURIComponent(c.id)}&back=${encodeURIComponent("/admin/material")}&edit=1&idx=${i + 1}`}
                                                className="flex items-center gap-2 text-xs px-2 py-1 rounded hover:bg-violet-100 text-[#4C1D95] font-medium flex-1 min-w-[180px]"
                                              >
                                                <span className="w-4 h-4 flex items-center justify-center bg-violet-200 text-[#4C1D95] rounded-full text-[9px] font-bold shrink-0">{String(i + 1).padStart(2, '0')}</span>
                                                <span className="flex-1 truncate">{t}</span>
                                              </Link>
                                              <div className="flex items-center gap-1">
                                                <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" title="Campos (texto, imagem, vídeo)"
                                                  onClick={() => setFieldsTopic({ slug: s, title: t, lesson: l.title, courseId: l.course_id })}>
                                                  🧩 Campos
                                                </Button>
                                                <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" title="Subtópicos"
                                                  onClick={() => setSubTopic({ slug: s, title: t, lesson: l.title, courseId: l.course_id, courseTitle: c.title })}>
                                                  🌿 Subtópicos
                                                </Button>
                                                <Button size="sm" variant="outline" className="h-6 w-6 p-0" title="Renomear" onClick={() => renameTopic(l, i, t)}>
                                                  <Pencil size={11} />
                                                </Button>
                                                <Button size="sm" variant="outline" className="h-6 w-6 p-0 text-red-600 border-red-200" title="Excluir" onClick={() => deleteTopic(l, i, t)}>
                                                  <Trash2 size={11} />
                                                </Button>
                                              </div>
                                              <span className="text-[10px] text-slate-500 whitespace-nowrap" title="Última atualização">
                                                🕓 {fmtDT(meta.updated_at)}
                                              </span>
                                              <div className="flex items-center gap-1 text-[10px]">
                                                <label className={`flex items-center gap-1 cursor-pointer px-1.5 py-0.5 rounded border ${meta.edit_complete ? "bg-amber-50 border-amber-300 text-amber-800" : "bg-white border-slate-200 text-slate-500"}`}>
                                                  <input type="checkbox" checked={meta.edit_complete} onChange={() => toggleTopicFlag(s, t, l.title, "edit_complete")} className="accent-amber-600 w-3 h-3" />
                                                  <span className="font-semibold">1. Edição</span>
                                                </label>
                                                <label className={`flex items-center gap-1 cursor-pointer px-1.5 py-0.5 rounded border ${meta.reviewed ? "bg-blue-50 border-blue-300 text-blue-800" : "bg-white border-slate-200 text-slate-500"} ${!meta.edit_complete ? "opacity-50 pointer-events-none" : ""}`}>
                                                  <input type="checkbox" checked={meta.reviewed} disabled={!meta.edit_complete} onChange={() => toggleTopicFlag(s, t, l.title, "reviewed")} className="accent-blue-600 w-3 h-3" />
                                                  <span className="font-semibold">2. Revisado</span>
                                                </label>
                                                <label className={`flex items-center gap-1 cursor-pointer px-1.5 py-0.5 rounded border ${meta.published ? "bg-emerald-50 border-emerald-300 text-emerald-800" : "bg-white border-slate-200 text-slate-500"} ${(!meta.edit_complete || !meta.reviewed) ? "opacity-50 pointer-events-none" : ""}`}>
                                                  <input type="checkbox" checked={meta.published} disabled={!meta.edit_complete || !meta.reviewed} onChange={() => toggleTopicFlag(s, t, l.title, "published")} className="accent-emerald-600 w-3 h-3" />
                                                  <span className="font-semibold">3. Publicar</span>
                                                </label>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>

                                    </div>
                                  )}
                                  {l.content && (
                                  <details className="mt-2">
                                    <summary className="text-xs text-[#4C1D95] cursor-pointer font-semibold">Ver conteúdo completo</summary>
                                    <div className="mt-2 p-3 bg-white border rounded whitespace-pre-wrap text-xs text-slate-700 max-h-96 overflow-auto">
                                      {l.content}
                                    </div>
                                  </details>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        ))}
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
      </div>

      {fieldsTopic && (
        <TopicFieldsDialog open onClose={() => setFieldsTopic(null)}
          slug={fieldsTopic.slug} title={fieldsTopic.title} lesson={fieldsTopic.lesson}
          upload={(f) => uploadCourseFile(f, fieldsTopic.courseId)} />
      )}
      {subTopic && (
        <SubtopicsDialog open onClose={() => setSubTopic(null)}
          slug={subTopic.slug} title={subTopic.title} lesson={subTopic.lesson} courseTitle={subTopic.courseTitle} courseId={subTopic.courseId}
          upload={(f) => uploadCourseFile(f, subTopic.courseId)} />
      )}

      <Dialog open={!!courseForm} onOpenChange={(o) => !o && setCourseForm(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{courseForm?.id ? "Editar disciplina" : "Nova disciplina"}</DialogTitle></DialogHeader>
          {courseForm && (
            <div className="space-y-3">
              <div>
                <label htmlFor="course-title" className="text-xs font-semibold">Nome da disciplina</label>
                <Input id="course-title" value={courseForm.title} placeholder="Ex.: 19. Química Verde"
                  onChange={e => setCourseForm({ ...courseForm, title: e.target.value })} />
              </div>
              <div>
                <label htmlFor="course-desc" className="text-xs font-semibold">Descrição</label>
                <Textarea id="course-desc" rows={3} value={courseForm.description}
                  onChange={e => setCourseForm({ ...courseForm, description: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="course-area" className="text-xs font-semibold">Área</label>
                  <select id="course-area" value={courseForm.area} onChange={e => setCourseForm({ ...courseForm, area: e.target.value })}
                    className="w-full border rounded-md h-10 px-2 text-sm bg-background">
                    {AREAS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                    {!AREAS.some(a => a.value === courseForm.area) && <option value={courseForm.area}>{courseForm.area}</option>}
                  </select>
                </div>
                <div>
                  <label htmlFor="course-level" className="text-xs font-semibold">Nível</label>
                  <select id="course-level" value={courseForm.level} onChange={e => setCourseForm({ ...courseForm, level: e.target.value })}
                    className="w-full border rounded-md h-10 px-2 text-sm bg-background">
                    <option value="fundamental">Fundamental</option>
                    <option value="medio">Médio</option>
                    <option value="olimpiada">Olimpíada</option>
                    {!["fundamental", "medio", "olimpiada"].includes(courseForm.level) && <option value={courseForm.level}>{courseForm.level}</option>}
                  </select>
                </div>
                <div>
                  <label htmlFor="course-hours" className="text-xs font-semibold">Horas</label>
                  <Input id="course-hours" type="number" value={courseForm.hours}
                    onChange={e => setCourseForm({ ...courseForm, hours: parseInt(e.target.value) || 0 })} />
                </div>
              </div>
              <p className="text-xs text-slate-500">O mesmo nome aparece no Painel do Professor (banco de questões). Uma disciplina nova começa oculta para os alunos.</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setCourseForm(null)}>Cancelar</Button>
            <Button onClick={saveCourse} disabled={savingCourse}>
              {savingCourse ? <Loader2 className="animate-spin mr-1" size={14} /> : <Save size={14} className="mr-1" />} Salvar disciplina
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deletingCourse} onOpenChange={(o) => { if (!o) { setDeletingCourse(null); setDeleteConfirm(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Excluir disciplina</DialogTitle></DialogHeader>
          {deletingCourse && (
            <div className="space-y-3 text-sm">
              <p>
                Isto apaga <strong>{deletingCourse.title}</strong> nos dois painéis, com seus {(lessonsByCourse[deletingCourse.id] || []).length} módulos,
                matrículas, avaliação e certificados. As questões do banco não são apagadas: ficam sem disciplina.
              </p>
              <div>
                <label htmlFor="course-delete-confirm" className="text-xs font-semibold">Digite o nome da disciplina para confirmar</label>
                <Input id="course-delete-confirm" value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDeletingCourse(null); setDeleteConfirm(""); }}>Cancelar</Button>
            <Button variant="destructive" onClick={removeCourse}
              disabled={savingCourse || deleteConfirm.trim() !== deletingCourse?.title.trim()}>
              <Trash2 size={14} className="mr-1" /> Excluir definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Lesson editor ===== */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader><DialogTitle>Editar aula — {editing?.title}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <p className="rounded-md border border-violet-200 bg-violet-50 p-3 text-sm text-slate-700"><strong>Disciplina em edição:</strong> {courses.find(c => c.id === editing.course_id)?.title ?? "Não informada"}</p>
              <div className="grid grid-cols-4 gap-2">
                <div className="col-span-3">
                  <label className="text-xs font-semibold">Título</label>
                  <Input value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-semibold">Ordem</label>
                  <Input type="number" value={editing.order_index} onChange={e => setEditing({ ...editing, order_index: parseInt(e.target.value) || 0 })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold">Módulo / unidade do curso</label>
                  <Input value={editing.module_title ?? ""} onChange={e => setEditing({ ...editing, module_title: e.target.value || null })} placeholder="Ex.: Módulo 01 — Fundamentos da Química" />
                </div>
                <div>
                  <label className="text-xs font-semibold">Ordem do módulo</label>
                  <Input type="number" min="1" value={editing.module_order ?? ""} onChange={e => setEditing({ ...editing, module_order: e.target.value ? parseInt(e.target.value) : null })} placeholder="1" />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">URL do vídeo (opcional)</label>
                <Input value={editing.video_url ?? ""} onChange={e => setEditing({ ...editing, video_url: e.target.value || null })} placeholder="https://..." />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold">XP</label>
                  <Input type="number" value={editing.xp_reward} onChange={e => setEditing({ ...editing, xp_reward: parseInt(e.target.value) || 0 })} />
                </div>
                <div>
                  <label className="text-xs font-semibold">Átomos</label>
                  <Input type="number" value={editing.coin_reward} onChange={e => setEditing({ ...editing, coin_reward: parseInt(e.target.value) || 0 })} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                <div className="p-3 rounded-lg border border-dashed border-violet-300 bg-violet-50/40">
                  <div className="text-xs font-bold text-[#4C1D95] mb-2 flex items-center gap-1">
                    <ImageIcon size={13} /> Imagem do capítulo
                  </div>
                  {editing.image_url && (
                    <img src={editing.image_url} alt="" className="max-h-28 rounded border mb-2" />
                  )}
                  <div className="flex gap-2 flex-wrap items-center">
                    <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-md bg-white border hover:bg-slate-50">
                      <FileUp size={12} /> {editing.image_url ? "Substituir" : "Enviar"}
                      <input type="file" accept="image/*" className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f || !editing) return;
                          setUploading(true);
                          try {
                            const url = await uploadCourseFile(f, editing.course_id);
                            setEditing({ ...editing, image_url: url });
                          } catch (err: any) { toast.error(err?.message ?? "Falha"); }
                          finally { setUploading(false); }
                        }} />
                    </label>
                    {editing.image_url && (
                      <Button size="sm" variant="outline" className="text-red-600 border-red-200"
                        onClick={() => setEditing({ ...editing, image_url: null })}>
                        <Trash2 size={12} />
                      </Button>
                    )}
                  </div>
                  <Input className="mt-2 text-xs" placeholder="ou cole a URL"
                    value={editing.image_url ?? ""}
                    onChange={e => setEditing({ ...editing, image_url: e.target.value || null })} />
                </div>

                <div className="p-3 rounded-lg border border-dashed border-violet-300 bg-violet-50/40">
                  <div className="text-xs font-bold text-[#4C1D95] mb-2 flex items-center gap-1">
                    <FileText size={13} /> Slide do capítulo (PPT/PDF)
                  </div>
                  {editing.slide_url && (
                    <a href={editing.slide_url} target="_blank" rel="noopener"
                      className="text-xs text-[#4C1D95] underline block mb-2 truncate">
                      📎 Ver slide atual
                    </a>
                  )}
                  <div className="flex gap-2 flex-wrap items-center">
                    <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-md bg-white border hover:bg-slate-50">
                      <FileUp size={12} /> {editing.slide_url ? "Substituir" : "Enviar"}
                      <input type="file" accept=".ppt,.pptx,.pdf,.key,.odp" className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f || !editing) return;
                          setUploading(true);
                          try {
                            const url = await uploadCourseFile(f, editing.course_id);
                            setEditing({ ...editing, slide_url: url });
                          } catch (err: any) { toast.error(err?.message ?? "Falha"); }
                          finally { setUploading(false); }
                        }} />
                    </label>
                    {editing.slide_url && (
                      <Button size="sm" variant="outline" className="text-red-600 border-red-200"
                        onClick={() => setEditing({ ...editing, slide_url: null })}>
                        <Trash2 size={12} />
                      </Button>
                    )}
                  </div>
                  <Input className="mt-2 text-xs" placeholder="ou cole a URL"
                    value={editing.slide_url ?? ""}
                    onChange={e => setEditing({ ...editing, slide_url: e.target.value || null })} />
                </div>
              </div>

              <div className="p-3 rounded-lg border border-dashed border-violet-300 bg-violet-50/40">
                <div className="text-xs font-bold text-[#4C1D95] mb-2 flex items-center gap-1">
                  <FileUp size={13} /> Anexar arquivos ao conteúdo
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-2 rounded-md bg-white border hover:bg-slate-50">
                    <ImageIcon size={13} /> Imagem
                    <input type="file" accept="image/*" className="hidden"
                      onChange={e => onUploadFile(e.target.files?.[0] ?? null, "image")} />
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-2 rounded-md bg-white border hover:bg-slate-50">
                    <FileText size={13} /> PowerPoint / PDF / DOC
                    <input type="file"
                      accept=".ppt,.pptx,.pdf,.doc,.docx,.xls,.xlsx,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/pdf"
                      className="hidden"
                      onChange={e => onUploadFile(e.target.files?.[0] ?? null, "file")} />
                  </label>
                  {uploading && <span className="text-xs text-slate-500 inline-flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> Enviando…</span>}
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  O arquivo será inserido no conteúdo abaixo como link markdown na posição do cursor.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold">Conteúdo (Markdown)</label>
                <Textarea
                  ref={contentRef}
                  rows={16}
                  value={editing.content ?? ""}
                  onChange={e => setEditing({ ...editing, content: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={saveLesson} disabled={saving} className="bg-[#4C1D95] hover:bg-[#3b1477]">
              {saving ? <Loader2 className="animate-spin mr-2" size={14} /> : <Save className="mr-2" size={14} />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Assessment editor ===== */}
      <Dialog open={!!assessment} onOpenChange={(o) => { if (!o) { setAssessment(null); setAssessmentCourse(null); } }}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Avaliação — {assessmentCourse?.title}</DialogTitle>
          </DialogHeader>
          {assessment && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-semibold">Título</label>
                  <Input value={assessment.title}
                    onChange={e => setAssessment({ ...assessment, title: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-semibold">Nota mínima</label>
                  <Input type="number" step="0.1" min={0} max={10}
                    value={assessment.passing_score}
                    onChange={e => setAssessment({ ...assessment, passing_score: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>

              <div className="flex justify-between items-center gap-2 flex-wrap">
                <div className="text-sm text-slate-600">
                  {assessment.questions.length} questão(ões)
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Button size="sm" variant="outline" onClick={() => setBulkOpen(true)}>
                    <FileText size={14} className="mr-1" /> Colar em massa
                  </Button>
                  <Button size="sm" onClick={addQuestion} className="bg-[#059669] hover:bg-[#047857]">
                    <Plus size={14} className="mr-1" /> Adicionar questão
                  </Button>
                </div>
              </div>


              <div className="space-y-3">
                {assessment.questions.map((qq, i) => (
                  <Card key={i} className="p-4 border-l-4 border-[#4C1D95]">
                    <div className="flex justify-between items-center mb-2">
                      <Badge className="bg-[#4C1D95]">Questão {i + 1}</Badge>
                      <Button size="sm" variant="ghost" onClick={() => deleteQuestion(i)}
                        className="text-red-600 hover:bg-red-50">
                        <Trash2 size={14} />
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="text-xs font-semibold">Enunciado</label>
                        <Textarea rows={2} value={qq.q}
                          onChange={e => updateQuestion(i, { q: e.target.value })} />
                      </div>

                      <div>
                        <label className="text-xs font-semibold">Contexto (situação-problema)</label>
                        <Textarea rows={2} value={qq.context ?? ""}
                          onChange={e => updateQuestion(i, { context: e.target.value })}
                          placeholder="Descreva um cenário real onde o conceito aparece..." />
                      </div>

                      <div>
                        <label className="text-xs font-semibold">Imagem de apoio</label>
                        <div className="flex gap-2 items-start">
                          <Input value={qq.image_url ?? ""}
                            onChange={e => updateQuestion(i, { image_url: e.target.value })}
                            placeholder="https://..." />
                          <label className="cursor-pointer inline-flex items-center gap-1 text-xs px-3 py-2 rounded-md bg-white border hover:bg-slate-50 shrink-0">
                            <ImageIcon size={13} /> Enviar
                            <input type="file" accept="image/*" className="hidden"
                              onChange={e => uploadQuestionImage(i, e.target.files?.[0] ?? null)} />
                          </label>
                        </div>
                        {qq.image_url && (
                          <div className="mt-2 relative inline-block">
                            <img src={qq.image_url} alt="" className="max-h-32 rounded border" />
                            <button type="button" onClick={() => updateQuestion(i, { image_url: "" })}
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5">
                              <X size={12} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="text-xs font-semibold">Alternativas (marque a correta)</label>
                        <div className="space-y-1">
                          {qq.options.map((opt, k) => (
                            <div key={k} className="flex items-center gap-2">
                              <input type="radio" name={`correct-${i}`} checked={qq.correct === k}
                                onChange={() => updateQuestion(i, { correct: k })} />
                              <span className="text-xs font-bold w-5">{String.fromCharCode(65 + k)})</span>
                              <Input value={opt}
                                onChange={e => {
                                  const opts = qq.options.slice(); opts[k] = e.target.value;
                                  updateQuestion(i, { options: opts });
                                }} />
                              {qq.options.length > 2 && (
                                <Button size="sm" variant="ghost"
                                  onClick={() => updateQuestion(i, {
                                    options: qq.options.filter((_, x) => x !== k),
                                    correct: qq.correct >= k && qq.correct > 0 ? qq.correct - 1 : qq.correct,
                                  })}>
                                  <X size={12} />
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                        {qq.options.length < 6 && (
                          <Button size="sm" variant="outline" className="mt-2"
                            onClick={() => updateQuestion(i, { options: [...qq.options, `Opção ${String.fromCharCode(65 + qq.options.length)}`] })}>
                            <Plus size={12} className="mr-1" /> Alternativa
                          </Button>
                        )}
                      </div>

                      <div>
                        <label className="text-xs font-semibold">Explicação (feedback ao aluno)</label>
                        <Textarea rows={2} value={qq.explanation ?? ""}
                          onChange={e => updateQuestion(i, { explanation: e.target.value })}
                          placeholder="Por que a alternativa correta é a certa?" />
                      </div>
                    </div>
                  </Card>
                ))}
                {assessment.questions.length === 0 && (
                  <div className="text-center text-slate-500 py-8 border-2 border-dashed rounded-lg">
                    Nenhuma questão. Clique em <strong>Adicionar questão</strong> para começar.
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setAssessment(null); setAssessmentCourse(null); }}>
              Cancelar
            </Button>
            <Button onClick={saveAssessment} disabled={savingAssessment}
              className="bg-[#4C1D95] hover:bg-[#3b1477]">
              {savingAssessment ? <Loader2 className="animate-spin mr-2" size={14} /> : <Save className="mr-2" size={14} />}
              Salvar avaliação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Bulk paste ===== */}
      <Dialog open={bulkOpen} onOpenChange={(o) => { setBulkOpen(o); if (!o) setBulkText(""); }}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Colar questões em massa</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-violet-50 border border-violet-200 text-xs text-slate-700 leading-relaxed">
              <div className="font-bold text-[#4C1D95] mb-1">Formato aceito (flexível)</div>
              <pre className="whitespace-pre-wrap font-mono text-[11px] bg-white p-2 rounded border">{`1) Qual é o símbolo químico do hidrogênio?
Contexto: (opcional) situação-problema em uma linha.
a) H2
*b) H
c) He
d) O
Resposta: B      ← ou marque a correta com "*" antes da letra
Explicação: (opcional) por que B está correta.

2) Próxima questão...
a) ...
b) ...
c) ...
d) ...
Resposta: A`}</pre>
              <ul className="list-disc pl-4 mt-2 space-y-0.5">
                <li>Separe as questões com uma linha em branco.</li>
                <li>Aceita <code>A)</code>, <code>A.</code>, <code>A-</code>, <code>(A)</code>, <code>[A]</code>.</li>
                <li>Marque a correta com <code>*</code>/<code>✓</code> antes da letra <strong>ou</strong> use uma linha <code>Resposta: X</code>.</li>
              </ul>
            </div>
            <Textarea
              rows={16}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="Cole aqui as questões..."
              className="font-mono text-xs"
            />
            {bulkText.trim() && (
              <div className="text-xs text-slate-600">
                Prévia: <strong>{parseBulkQuestions(bulkText).length}</strong> questão(ões) reconhecida(s).
              </div>
            )}
          </div>
          <DialogFooter className="gap-2 flex-wrap">
            <Button variant="outline" onClick={() => { setBulkOpen(false); setBulkText(""); }}>
              Cancelar
            </Button>
            <Button variant="outline" onClick={() => applyBulkPaste("replace")}
              className="text-red-600 border-red-200">
              Substituir todas
            </Button>
            <Button onClick={() => applyBulkPaste("append")}
              className="bg-[#4C1D95] hover:bg-[#3b1477]">
              <Plus size={14} className="mr-1" /> Adicionar ao final
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

}
