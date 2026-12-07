import { useEffect, useState } from "react";
import { GAME_FEEDBACK_EVENT, type GameReaction } from "@/lib/gameFeedback";
import welcome from "@/assets/professor/welcome-clean.png.asset.json";
import correct from "@/assets/professor/correct-clean.png.asset.json";
import retry from "@/assets/professor/retry.png.asset.json";
import phase from "@/assets/professor/phase.png.asset.json";
import level from "@/assets/professor/level-clean.png.asset.json";
import thinking from "@/assets/professor/thinking.png.asset.json";
import experiment from "@/assets/professor/experiment.png.asset.json";

const STICKERS = { welcome, correct, retry, phase, level, thinking, experiment };
const MESSAGES: Record<GameReaction, string> = {
  welcome: "Vamos descobrir juntos!",
  correct: "Boa! Você acertou!",
  retry: "Faz parte! Vamos tentar de novo?",
  phase: "Parabéns! Mais uma etapa conquistada!",
  level: "Parabéns! Você subiu de nível!",
  thinking: "Estou torcendo por você!",
  experiment: "Vamos ver a ciência acontecer!",
};

export default function GameProfessor({ owner }: { owner: string }) {
  const [feedback, setFeedback] = useState<{ reaction: GameReaction; message?: string }>({ reaction: "welcome" });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let celebratingUntil = 0;
    setFeedback({ reaction: "welcome" });
    function react(reaction: GameReaction, message?: string) {
      if (Date.now() < celebratingUntil && reaction !== "level") return;
      if (reaction === "level") celebratingUntil = Date.now() + 5000;
      setFeedback({ reaction, message });
      clearTimeout(timer);
      timer = setTimeout(() => setFeedback({ reaction: "thinking" }), 6000);
    }
    const experience = (event: Event) => {
      if (!(event instanceof CustomEvent) || event.detail.owner !== owner) return;
      if (event.detail.level > event.detail.previous) react("level", `Parabéns! Você alcançou o nível ${event.detail.level}!`);
      else react(event.detail.reaction ?? "phase");
    };
    const game = (event: Event) => {
      if (!(event instanceof CustomEvent) || !(event.detail.reaction in STICKERS)) return;
      react(event.detail.reaction, event.detail.message);
    };
    window.addEventListener("game-experience", experience);
    window.addEventListener(GAME_FEEDBACK_EVENT, game);
    return () => { clearTimeout(timer); window.removeEventListener("game-experience", experience); window.removeEventListener(GAME_FEEDBACK_EVENT, game); };
  }, [owner]);
  return <div data-game-professor={feedback.reaction} className="flex min-h-24 items-center gap-3 print:hidden">
    <img key={feedback.reaction} src={STICKERS[feedback.reaction].url} alt="Professor de Química" width={96} height={96} className="h-24 w-24 shrink-0 object-contain motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300" />
    <p aria-live="polite" aria-atomic="true" className="min-w-0 break-words text-sm font-semibold text-foreground">{feedback.message ?? MESSAGES[feedback.reaction]}</p>
  </div>;
}