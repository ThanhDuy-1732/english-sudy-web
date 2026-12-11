/** CEFR levels, shared by the grammar roadmap and vocabulary (kept apart so pages need not load the roadmap). */
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];
export const isCefrLevel = (value: unknown): value is CefrLevel =>
  typeof value === "string" && (CEFR_LEVELS as readonly string[]).includes(value);

/** What a word of each level looks like, for the word prompt. */
export const CEFR_WORD_HINT: Record<CefrLevel, string> = {
  A1: "very basic everyday words a beginner learns first",
  A2: "common words for simple daily situations",
  B1: "words for familiar topics, work, travel and opinions",
  B2: "less common words for abstract topics, news and discussion",
  C1: "advanced, precise words used in academic and professional writing",
  C2: "rare, nuanced or idiomatic words of a near-native speaker",
};
