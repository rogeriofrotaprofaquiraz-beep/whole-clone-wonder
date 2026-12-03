/** Sinais curtos para jogos de sala; nunca impede a partida se o navegador bloquear áudio. */
export function playGameTone(kind: "right" | "wrong" | "draw", enabled = true) {
  if (!enabled) return;
  try {
    const ctx = new AudioContext();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    oscillator.type = kind === "wrong" ? "sawtooth" : "sine";
    oscillator.frequency.setValueAtTime(kind === "right" ? 660 : kind === "draw" ? 520 : 180, now);
    if (kind === "right") oscillator.frequency.setValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === "wrong" ? 0.45 : 0.28));
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + (kind === "wrong" ? 0.45 : 0.28));
    oscillator.addEventListener("ended", () => void ctx.close());
  } catch { /* o jogo continua sem som */ }
}
