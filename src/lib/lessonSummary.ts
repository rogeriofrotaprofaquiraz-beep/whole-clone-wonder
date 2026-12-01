/** Reserved presentation flag in the existing per-topic presentation settings. */
export const SUMMARY_HIDDEN_KEY = "__summary_hidden";
/** The legacy final screen is retired, including topics with old restore flags. */
export const summaryEnabled = (_settings?: Record<string, string>) => false;

/** An intentionally emptied field must not resurrect generated content. */
export function lessonSection<T>(saved: T | null | undefined, generated: T): T {
  return saved ?? generated;
}