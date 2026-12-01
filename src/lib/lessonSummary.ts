/** Reserved presentation flag in the existing per-topic presentation settings. */
export const SUMMARY_HIDDEN_KEY = "__summary_hidden";
export const summaryEnabled = (settings?: Record<string, string>) => settings?.[SUMMARY_HIDDEN_KEY] !== "1";

/** An intentionally emptied field must not resurrect generated content. */
export function lessonSection<T>(saved: T | null | undefined, generated: T): T {
  return saved ?? generated;
}