import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import GameCheckpoint, { GameScope, useGameFinish, useGameMemo, useGameState } from "./GameCheckpoint";
import ContinuousRound from "./ContinuousRound";
import { readExperience } from "@/lib/gameExperience";

const db = vi.hoisted(() => ({ owner: "aluno-a", rows: new Map<string, unknown>() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: { user: { id: db.owner } } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
  from: () => ({
    select: () => {
      const filters: Record<string, string> = {};
      const query = { eq: (key: string, value: string) => { filters[key] = value; return query; }, maybeSingle: async () => ({ data: db.rows.get(`${filters.user_id}:${filters.game_key}`) ?? null, error: null }) };
      return query;
    },
    upsert: async (row: { user_id: string; game_key: string; state: unknown; updated_at: string }) => { db.rows.set(`${row.user_id}:${row.game_key}`, { state: row.state, updated_at: row.updated_at }); return { error: null }; },
  }),
} }));

beforeEach(() => { db.rows.clear(); db.owner = "aluno-a"; localStorage.clear(); });
afterEach(cleanup);

function Game({ finish = () => {} }: { finish?: (right: number, wrong: number) => void }) {
  const [score, setScore] = useGameState("test.score", 0);
  const [selected, setSelected] = useGameState<number | null>("test.selected", null);
  const [done, setDone] = useGameState("test.done", false);
  const deck = useGameMemo("test.deck", () => [Math.random(), Math.random()], []);
  const pay = useGameFinish(finish);
  return <><output aria-label="score">{score}</output><output aria-label="selected">{selected ?? "none"}</output><output aria-label="deck">{deck.join(",")}</output><button onClick={() => { if (selected !== null) return; setSelected(0); setScore((value) => value + 4); }}>answer</button><button onClick={() => { setDone(true); pay(1, 0); }}>finish</button><button onClick={() => { setDone(false); setSelected(null); setScore(0); }}>restart</button><output aria-label="done">{String(done)}</output></>;
}
async function save() {
  fireEvent.click(screen.getByRole("button", { name: "Salvar partida" }));
  await waitFor(() => expect(db.rows.size).toBeGreaterThan(0));
}
it("returns to the saved answer, score and deck in a fresh browser cache", async () => {
  const view = render(<GameCheckpoint gameKey="quiz"><Game /></GameCheckpoint>);
  fireEvent.click(await screen.findByText("answer"));
  const deck = screen.getByLabelText("deck").textContent;
  await save(); view.unmount(); localStorage.clear();
  render(<GameCheckpoint gameKey="quiz"><Game /></GameCheckpoint>);
  await waitFor(() => expect(screen.getByLabelText("score")).toHaveTextContent("4"));
  expect(screen.getByLabelText("selected")).toHaveTextContent("0");
  expect(screen.getByLabelText("deck").textContent).toBe(deck);
  fireEvent.click(screen.getByText("answer"));
  expect(screen.getByLabelText("score")).toHaveTextContent("4");
});
it("does not load another participant's score", async () => {
  const first = render(<GameCheckpoint gameKey="quiz"><Game /></GameCheckpoint>);
  fireEvent.click(await screen.findByText("answer")); await save(); first.unmount();
  db.owner = "aluno-b";
  render(<GameCheckpoint gameKey="quiz"><Game /></GameCheckpoint>);
  await waitFor(() => expect(screen.getByLabelText("score")).toHaveTextContent("0"));
  expect(screen.getByLabelText("selected")).toHaveTextContent("none");
});
it("starts fresh without delayed writes bringing back the previous match", async () => {
  render(<GameCheckpoint gameKey="quiz"><Game /></GameCheckpoint>);
  fireEvent.click(await screen.findByText("answer"));
  await save();
  fireEvent.click(screen.getByRole("button", { name: "Nova partida" }));
  fireEvent.click(screen.getByRole("button", { name: "Começar de novo" }));
  await waitFor(() => expect(screen.getByLabelText("score")).toHaveTextContent("0"));
  expect(screen.getByLabelText("selected")).toHaveTextContent("none");
});
it("does not deliver a completed reward again after resuming", async () => {
  const finish = vi.fn();
  const first = render(<GameCheckpoint gameKey="eras"><GameScope id="jornada-1"><Game finish={finish} /></GameScope></GameCheckpoint>);
  fireEvent.click(await screen.findByText("finish")); await save(); first.unmount(); localStorage.clear();
  render(<GameCheckpoint gameKey="eras"><GameScope id="jornada-1"><Game finish={finish} /></GameScope></GameCheckpoint>);
  fireEvent.click(await screen.findByText("finish"));
  expect(finish).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("restart")); fireEvent.click(screen.getByText("finish"));
  expect(finish).toHaveBeenCalledTimes(2);
});

it("continues indefinitely with fresh stages, retaining XP and not repaying the old stage", async () => {
  const finish = vi.fn();
  const first = render(<GameCheckpoint gameKey="continuous"><GameScope id="existing-match"><ContinuousRound><Game finish={finish} /></ContinuousRound></GameScope></GameCheckpoint>);
  fireEvent.click(await screen.findByText("finish"));
  await waitFor(() => expect(readExperience(db.owner).xp).toBe(4));
  await save(); first.unmount();
  render(<GameCheckpoint gameKey="continuous"><GameScope id="existing-match"><ContinuousRound><Game finish={finish} /></ContinuousRound></GameScope></GameCheckpoint>);
  fireEvent.click(await screen.findByText("finish"));
  expect(finish).toHaveBeenCalledTimes(1);
  for (let stage = 0; stage < 20; stage++) {
    fireEvent.click(await screen.findByRole("button", { name: "Continuar jogando" }));
    expect(screen.getByLabelText("done")).toHaveTextContent("false");
    fireEvent.click(screen.getByText("finish"));
  }
  await waitFor(() => expect(readExperience(db.owner).xp).toBe(84));
  expect(finish).toHaveBeenCalledTimes(21);
});