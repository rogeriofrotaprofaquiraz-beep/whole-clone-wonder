import { useGameState, useHasGameValue } from "@/components/game/GameCheckpoint";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { DIFFICULTIES, LEVELS } from "@/lib/aula";
import {
  EMPTY_STUDY_FILTERS, GRADE_OPTIONS, gradeFromBirth, levelForGrade, studySelectionLabel,
  type StudyFilters,
} from "@/lib/studyFilters";

export type DisciplineOption = { key: string; label: string };

export function useStudyFilters() {
  const restored = useHasGameValue("study.filters");
  const [filters, setFilters] = useGameState<StudyFilters>("study.filters", EMPTY_STUDY_FILTERS);
  const [disciplines, setDisciplines] = useState<DisciplineOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [suggestion, setSuggestion] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data: sessionData }, { data: disciplineData }] = await Promise.all([
        supabase.auth.getSession(),
        supabase.from("question_disciplines").select("key,label").order("sort"),
      ]);
      if (!active) return;
const list = (disciplineData ?? []) as DisciplineOption[];
      setDisciplines(list);
      const uid = sessionData.session?.user.id;
      if (!uid) { setLoading(false); return; }
      const { data: profile } = await supabase.from("profiles").select("birth_date").eq("id", uid).maybeSingle();
      const { data: memberships } = await supabase.from("class_members").select("class_id").eq("user_id", uid).eq("status", "approved");
      let grade: number | undefined;
      const classIds = (memberships ?? []).map((item) => item.class_id);
      if (classIds.length) {
        const { data: classes } = await supabase.from("classes").select("grade_year").in("id", classIds);
        const grades = (classes ?? []).map((item) => item.grade_year).filter((item): item is number => typeof item === "number");
        if (grades.length) grade = Math.max(...grades);
      }
      const classGrade = grade;
      grade ??= gradeFromBirth(profile?.birth_date);
      if (!active) return;
      if (!restored) setFilters({ disciplines: [], gradeYear: grade, level: levelForGrade(grade) });
      setSuggestion(classGrade
        ? `Sugestão da sua turma: ${GRADE_OPTIONS.find((item) => item.value === grade)?.label}.`
        : grade ? `Sugestão pela idade cadastrada: ${GRADE_OPTIONS.find((item) => item.value === grade)?.label}.`
          : "Cadastre sua turma e data de nascimento para receber uma sugestão automática.");
      setLoading(false);
    }
    load().catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return { filters, setFilters, disciplines, loading, suggestion };
}

export function StudyFiltersPanel({ value, onChange, disciplines, suggestion, compact = false }: {
  value: StudyFilters;
  onChange: (next: StudyFilters) => void;
  disciplines: DisciplineOption[];
  suggestion?: string;
  compact?: boolean;
}) {
  const toggleDiscipline = (key: string) => onChange({
    ...value,
    disciplines: value.disciplines.includes(key)
      ? value.disciplines.filter((item) => item !== key)
      : [...value.disciplines, key],
  });
  const select = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground";
  return (
    <Card className={compact ? "space-y-3 p-4 text-left" : "space-y-4 p-5 text-left"}>
      <div>
        <h3 className="font-bold text-foreground">Conteúdo das perguntas</h3>
        <p className="text-xs text-muted-foreground">Escolha uma ou várias disciplinas, o nível e a série. A sugestão do cadastro pode ser alterada.</p>
        {suggestion && <p className="mt-1 text-xs font-medium text-primary">{suggestion}</p>}
      </div>
      <details className="rounded-md border border-border bg-background p-3">
        <summary className="cursor-pointer text-sm font-semibold text-foreground">{studySelectionLabel(value, disciplines)}</summary>
        <div className="mt-3 grid max-h-48 gap-2 overflow-auto sm:grid-cols-2">
          {disciplines.map((discipline) => (
            <label key={discipline.key} className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" checked={value.disciplines.includes(discipline.key)} onChange={() => toggleDiscipline(discipline.key)} />
              {discipline.label}
            </label>
          ))}
        </div>
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => onChange({ ...value, disciplines: [] })}>Selecionar todas</Button>
      </details>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="study-grade">Série</Label>
          <select id="study-grade" className={select} value={value.gradeYear ?? ""} onChange={(event) => {
            const gradeYear = event.target.value ? Number(event.target.value) : undefined;
            onChange({ ...value, gradeYear, level: levelForGrade(gradeYear) });
          }}>
            <option value="">Todas</option>
            {GRADE_OPTIONS.map((grade) => <option key={grade.value} value={grade.value}>{grade.label}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="study-level">Nível de ensino</Label>
          <select id="study-level" className={select} value={value.level ?? ""} onChange={(event) => onChange({ ...value, level: event.target.value || undefined })}>
            <option value="">Todos</option>
            {LEVELS.map((level) => <option key={level.value} value={level.value}>{level.emoji} {level.label}</option>)}
          </select>
        </div>
        <div>
          <Label htmlFor="study-difficulty">Dificuldade</Label>
          <select id="study-difficulty" className={select} value={value.difficulty ?? ""} onChange={(event) => onChange({ ...value, difficulty: event.target.value ? Number(event.target.value) : undefined })}>
            <option value="">Todas</option>
            {DIFFICULTIES.map((difficulty) => <option key={difficulty.value} value={difficulty.value}>{difficulty.value}★ {difficulty.label}</option>)}
          </select>
        </div>
      </div>
    </Card>
  );
}
