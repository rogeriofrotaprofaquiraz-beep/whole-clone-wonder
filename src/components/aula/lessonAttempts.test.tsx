import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import TopicSlideDeck from "./TopicSlideDeck";
import { ActivityPlayer } from "./ActivityBuilder";
import type { Activity } from "@/lib/activities";

vi.mock("@/lib/deckScore", () => ({ deckPercent: (s: number, n: number) => Math.round(s / (n * 3) * 100), saveDeckScore: vi.fn(), logDeckScore: vi.fn().mockResolvedValue(undefined) }));
const activity: Activity = { questions: [{ id: "q1", type: "multipla", prompt: "Qual é sólido?", options: ["Gelo", "Vapor"], correct: [0], explanation: "O gelo é água no estado sólido." }] };
beforeEach(() => { cleanup(); localStorage.clear(); });

describe("tentativa única nas aulas", () => {
  it("bloqueia a segunda resposta incorreta, guarda o erro e só avança após a correção", () => {
    const done = vi.fn();
    const view = render(<ActivityPlayer activity={activity} progressKey="test-attempt" onDone={done} />);
    fireEvent.click(screen.getByRole("button", { name: "Vapor" }));
    fireEvent.click(screen.getByRole("button", { name: "Responder" }));
    expect(screen.getByRole("button", { name: "Gelo" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Gelo");
    expect(screen.getByRole("status")).toHaveTextContent("O gelo é água no estado sólido.");
    expect(done).not.toHaveBeenCalled();
    view.unmount();
    render(<ActivityPlayer activity={activity} progressKey="test-attempt" onDone={done} />);
    expect(screen.getByRole("button", { name: "Gelo" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    expect(done).toHaveBeenCalledExactlyOnceWith(0, 0);
  });
  it("mostra a resposta salva na revisão sem permitir alterá-la ou avançar a tentativa", () => {
    localStorage.setItem("review-attempt", JSON.stringify({ q1: { ok: false, response: 1 } }));
    const done = vi.fn();
    render(<ActivityPlayer activity={activity} progressKey="review-attempt" onDone={done} reviewMode />);
    expect(screen.getByRole("button", { name: /Vapor/ })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Resposta correta:");
    expect(screen.queryByRole("button", { name: "Responder" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continuar" })).not.toBeInTheDocument();
    expect(done).not.toHaveBeenCalled();
  });
  it("permite concluir o slide após erro sem oferecer nova tentativa", () => {
    const finish = vi.fn();
    render(<TopicSlideDeck slug="one" slides={[{ title: "Questão", emoji: "", lines: [], kind: "atividade", activity }]} onFinish={finish} />);
    fireEvent.click(screen.getByRole("button", { name: "Vapor" }));
    fireEvent.click(screen.getByRole("button", { name: "Responder" }));
    fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));
    expect(finish).toHaveBeenCalledTimes(1);
  });
  it("bloqueia a pergunta de compreensão após erro e mantém o bloqueio ao reabrir", () => {
    vi.useFakeTimers();
    const slides = [{ title: "Matéria", emoji: "", lines: ["A química investiga transformações da matéria. Conhecemos substâncias diferentes e propriedades importantes."] }];
    const finish = vi.fn();
    const view = render(<TopicSlideDeck slug="comprehension" slides={slides} onFinish={finish} />);
    act(() => { vi.advanceTimersByTime(6000); });
    const options = screen.getAllByRole("button").filter(b => !["Voltar", "Concluir"].includes(b.textContent?.trim() || ""));
    const wrong = options.find(b => !slides[0].lines[0].includes(b.textContent || ""));
    expect(wrong).toBeDefined();
    if (!wrong) throw new Error("Missing distractor");
    fireEvent.click(wrong);
    expect(wrong).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Resposta incorreta.");
    expect(screen.getByRole("button", { name: "Concluir" })).toBeEnabled();
    view.unmount();
    render(<TopicSlideDeck slug="comprehension" slides={slides} onFinish={finish} />);
    expect(screen.getByRole("button", { name: wrong.textContent || "" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Concluir" }));
    expect(finish).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});