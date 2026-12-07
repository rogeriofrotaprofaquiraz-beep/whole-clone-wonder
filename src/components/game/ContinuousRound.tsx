import { createContext, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GameScope, useGameState } from "./GameCheckpoint";

export const ContinuousContext = createContext<(() => void) | null>(null);

/** Bounded boards remain playable; a new stage uses a new saved scope, not a new wallet reward for the old board. */
export default function ContinuousRound({ children }: { children: ReactNode }) {
  const [cycle, setCycle] = useGameState("continuous.cycle", 0);
  const [completed, setCompleted] = useGameState("continuous.completed", false);
  const content = <ContinuousContext.Provider value={() => setCompleted(true)}>{children}</ContinuousContext.Provider>;
  return <div className="space-y-4">
    {cycle === 0 ? <div key={cycle}>{content}</div> : <GameScope id={`continuous-${cycle}`}>{content}</GameScope>}
    {completed && <div className="flex justify-center border-t border-border pt-4"><Button size="lg" onClick={() => { setCompleted(false); setCycle(value => value + 1); }}>Continuar jogando<ArrowRight className="ml-2 h-4 w-4" /></Button></div>}
  </div>;
}