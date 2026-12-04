import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { ChemistryEra } from "@/lib/chemistryEras";
import { eraStory } from "@/lib/eraStories";

export default function EraStoryCard({ era }: { era: ChemistryEra }) {
  const story = eraStory(era);
  return (
    <Card className="space-y-4 border-primary/40 p-5" aria-label={`História de ${era.discovery}`}>
      <div>
        <Badge variant="secondary">📖 História da descoberta</Badge>
        <h3 className="mt-2 text-xl font-black text-foreground">{era.discovery}</h3>
        <p className="mt-1 text-sm font-semibold text-primary">{story.when}</p>
      </div>
      <p className="text-sm leading-6 text-foreground">{story.story}</p>
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <section className="rounded-lg bg-muted p-3">
          <h4 className="font-bold text-foreground">O que mudou?</h4>
          <p className="mt-1 leading-5 text-muted-foreground">{story.impact}</p>
        </section>
        <section className="rounded-lg bg-muted p-3">
          <h4 className="font-bold text-foreground">Como evoluiu?</h4>
          <p className="mt-1 leading-5 text-muted-foreground">{story.improvements}</p>
        </section>
      </div>
      <p className="rounded-lg border border-dashed border-primary/50 p-3 text-sm leading-5 text-foreground"><b>💡 Curiosidade:</b> {story.curiosity}</p>
    </Card>
  );
}
