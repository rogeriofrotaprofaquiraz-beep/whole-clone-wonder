import { useLocation, useSearchParams } from "react-router-dom";
import TeamRaceBoard from "./TeamRaceBoard";

export default function TeamRaceBar() {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const id = params.get("disputa");
  if (!id || pathname === "/multiplayer") return null;
  return <div className="bg-background text-foreground p-4 border-b border-border"><div className="max-w-5xl mx-auto"><TeamRaceBoard key={id} id={id} compact/></div></div>;
}