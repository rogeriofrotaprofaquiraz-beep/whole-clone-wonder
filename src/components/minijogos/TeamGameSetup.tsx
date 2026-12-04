import { useGameState } from "@/components/game/GameCheckpoint";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QUESTION_COUNTS } from "@/lib/miniGames";
import { RACE_TEAM_NAMES } from "@/lib/teamRace";

export default function TeamGameSetup({ title, emoji, description, teamOptions = [2], onStart }: {
  title: string;
  emoji: string;
  description: string;
  teamOptions?: number[];
  onStart: (names: string[], perTeam: number) => void;
}) {
  const [teams, setTeams] = useGameState("TeamGameSetup.TeamGameSetup.teams", teamOptions[0]);
  const [names, setNames] = useGameState("TeamGameSetup.TeamGameSetup.names", RACE_TEAM_NAMES);
  return (
    <Card className="space-y-4 p-6 text-center">
      <h2 className="text-xl font-bold text-foreground">{emoji} {title}</h2>
      <p className="text-muted-foreground">{description}</p>
      {teamOptions.length > 1 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-foreground">Quantas equipes?</p>
          <div className="flex flex-wrap justify-center gap-2">
            {teamOptions.map((n) => <Button key={n} variant={teams === n ? "default" : "outline"} onClick={() => setTeams(n)}>{n} equipes</Button>)}
          </div>
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {names.slice(0, teams).map((name, index) => (
          <Input key={index} value={name} aria-label={`Nome da equipe ${index + 1}`} className="font-bold"
            onChange={(event) => setNames((all) => all.map((item, i) => i === index ? event.target.value : item))} />
        ))}
      </div>
      <p className="text-sm font-semibold text-foreground">Perguntas por equipe</p>
      <div className="flex flex-wrap justify-center gap-3">
        {QUESTION_COUNTS.map((count) => (
          <Button key={count} size="lg" onClick={() => onStart(names.slice(0, teams).map((name, index) => name.trim() || RACE_TEAM_NAMES[index]), count)}>{count}</Button>
        ))}
      </div>
    </Card>
  );
}
