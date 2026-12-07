import { useEffect, useState } from "react";
import { Trophy, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { experienceProgress, readExperience } from "@/lib/gameExperience";
import { Progress } from "@/components/ui/progress";
import GameProfessor from "./GameProfessor";

export default function GameExperience() {
  const [owner, setOwner] = useState("guest");
  const [xp, setXp] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setOwner(data.session?.user.id ?? "guest"));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setOwner(session?.user.id ?? "guest"));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    setXp(readExperience(owner).xp);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = (event: Event) => {
      setXp(readExperience(owner).xp);
      if (!(event instanceof CustomEvent) || event.detail.owner !== owner || event.detail.level <= event.detail.previous) return;
      toast.success(`Parabéns! Você alcançou o nível ${event.detail.level}`);
      setCelebrating(true);
      clearTimeout(timer);
      timer = setTimeout(() => setCelebrating(false), 2400);
    };
    window.addEventListener("game-experience", update);
    window.addEventListener("storage", update);
    return () => { clearTimeout(timer); window.removeEventListener("game-experience", update); window.removeEventListener("storage", update); };
  }, [owner]);
  const progress = experienceProgress(xp);
  return <section aria-label="Experiência do jogador" className={`mb-4 space-y-2 border-b border-border px-4 py-3 ${celebrating ? "bg-primary/10 motion-safe:animate-pulse" : ""}`}>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="flex items-center gap-2 font-bold text-foreground"><Trophy className="h-4 w-4 text-primary" />Nível {progress.level}{celebrating && <Sparkles className="h-4 w-4 text-primary motion-safe:animate-bounce" />}</span>
      <span className="font-semibold text-primary">{progress.xp} XP</span>
      <span className="text-muted-foreground">Faltam {progress.remaining} XP · Nível {progress.level + 1}</span>
    </div>
    <Progress value={progress.percent} aria-label={`Progresso até o nível ${progress.level + 1}`} />
    <GameProfessor owner={owner} />
  </section>;
}