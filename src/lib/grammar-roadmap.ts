import type { GrammarTopic } from "./grammar-data";
import { asArray } from "./safe-json";

/** CEFR grammar roadmap: lesson list per level, AI-written theory cached per lesson, stars per lesson. */

import { CEFR_LEVELS, isCefrLevel, type CefrLevel } from "./cefr";
export { CEFR_LEVELS, isCefrLevel, type CefrLevel };

export type Difficulty = 1 | 2 | 3;
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: "Dễ", 2: "Vừa", 3: "Khó" };
export const starText = (stars: number) => `${"★".repeat(stars)}${"☆".repeat(3 - stars)}`;
export const DIFFICULTY_PARAM: Record<Difficulty, "easy" | "medium" | "hard"> = { 1: "easy", 2: "medium", 3: "hard" };

export const LEVEL_INFO: Record<CefrLevel, { name: string; goal: string }> = {
  A1: { name: "Căn bản", goal: "Câu đơn, động từ be, hiện tại đơn và những nhu cầu quen thuộc." },
  A2: { name: "Sơ cấp", goal: "Kể chuyện quá khứ, nói về kế hoạch, so sánh và mô tả." },
  B1: { name: "Trung cấp", goal: "Thì hoàn thành, câu điều kiện, bị động và mệnh đề quan hệ." },
  B2: { name: "Trung cao cấp", goal: "Câu điều kiện hỗn hợp, động từ khuyết thiếu suy đoán, câu tường thuật đầy đủ." },
  C1: { name: "Cao cấp", goal: "Đảo ngữ, câu chẻ, mệnh đề phân từ và văn phong trang trọng." },
  C2: { name: "Thành thạo", goal: "Sắc thái tinh tế, cấu trúc hiếm và lựa chọn văn phong." },
};

export interface RoadmapLesson {
  id: string;
  level: CefrLevel;
  title: string;
  /** Short Vietnamese group label shown above the title. */
  group: string;
}

// Built from public CEFR grammar inventories (English Profile, British Council core inventory).
const RAW: Record<CefrLevel, [string, string][]> = {
  A1: [
    ["Từ loại", "To be & subject pronouns"],
    ["Từ loại", "Object pronouns"],
    ["Từ loại", "Nouns & plurals"],
    ["Từ loại", "Possessive adjectives & 's"],
    ["Từ loại", "This, that, these, those"],
    ["Mạo từ", "A, an & the"],
    ["Lượng từ", "Some & any"],
    ["Thì", "Present simple"],
    ["Thì", "Present continuous"],
    ["Trạng từ", "Adverbs of frequency"],
    ["Giới từ", "Prepositions of time: in, on, at"],
    ["Giới từ", "Prepositions of place"],
    ["Cấu trúc câu", "There is / there are"],
    ["Cấu trúc câu", "Yes/no questions & short answers"],
    ["Cấu trúc câu", "Wh- questions"],
    ["Động từ khuyết thiếu", "Can & can't"],
    ["Cấu trúc câu", "Imperatives"],
  ],
  A2: [
    ["Thì", "Past simple of be"],
    ["Thì", "Past simple: regular & irregular verbs"],
    ["Thì", "Past continuous"],
    ["Thì", "Present perfect: ever & never"],
    ["Tương lai", "Be going to"],
    ["Tương lai", "Will for predictions & decisions"],
    ["Tương lai", "Present continuous for future plans"],
    ["So sánh", "Comparative adjectives"],
    ["So sánh", "Superlative adjectives"],
    ["So sánh", "As … as & not as … as"],
    ["Lượng từ", "Countable & uncountable nouns: much, many, a lot of"],
    ["Lượng từ", "Too & enough"],
    ["Động từ khuyết thiếu", "Have to, must & mustn't"],
    ["Động từ khuyết thiếu", "Should for advice"],
    ["Dạng thức động từ", "Verb + -ing or to-infinitive (like, want, enjoy)"],
    ["Liên từ", "And, but, so, because"],
    ["Trạng từ", "Adverbs of manner"],
  ],
  B1: [
    ["Thì", "Present perfect: for, since, already, yet, just"],
    ["Thì", "Present perfect vs past simple"],
    ["Thì", "Present perfect continuous"],
    ["Thì", "Past perfect"],
    ["Thì", "Used to & would for past habits"],
    ["Tương lai", "Future continuous"],
    ["Câu điều kiện", "Zero & first conditional"],
    ["Câu điều kiện", "Second conditional"],
    ["Câu bị động", "Passive: present & past simple"],
    ["Mệnh đề", "Defining relative clauses"],
    ["Mệnh đề", "Non-defining relative clauses"],
    ["Câu tường thuật", "Reported statements"],
    ["Động từ khuyết thiếu", "Might, may & could for possibility"],
    ["Động từ khuyết thiếu", "Can, could & be able to"],
    ["Dạng thức động từ", "Gerunds & infinitives after verbs"],
    ["Cụm động từ", "Phrasal verbs: separable & inseparable"],
    ["Cấu trúc câu", "Question tags"],
    ["Cấu trúc câu", "So & such"],
  ],
  B2: [
    ["Thì", "Narrative tenses together"],
    ["Thì", "Future perfect & future perfect continuous"],
    ["Câu điều kiện", "Third conditional"],
    ["Câu điều kiện", "Mixed conditionals"],
    ["Câu điều kiện", "Unless, as long as, provided that"],
    ["Ước muốn", "Wish & if only"],
    ["Câu bị động", "Passive in all tenses"],
    ["Câu bị động", "Have / get something done"],
    ["Câu bị động", "It is said that … / He is believed to …"],
    ["Câu tường thuật", "Reported questions & commands"],
    ["Câu tường thuật", "Reporting verbs (suggest, deny, admit…)"],
    ["Động từ khuyết thiếu", "Must, can't & might have + past participle"],
    ["Động từ khuyết thiếu", "Should have & needn't have"],
    ["Mệnh đề", "Relative clauses with prepositions & whose"],
    ["Liên từ", "Although, despite & in spite of"],
    ["Liên từ", "Linking words of purpose: so that, in order to"],
    ["Cấu trúc câu", "Used to, be used to & get used to"],
    ["Mạo từ", "Articles: advanced uses"],
  ],
  C1: [
    ["Đảo ngữ", "Inversion after negative adverbials"],
    ["Đảo ngữ", "Inverted conditionals (Had I known…)"],
    ["Câu chẻ", "Cleft sentences: It is … that / What … is"],
    ["Mệnh đề", "Participle clauses"],
    ["Mệnh đề", "Reduced relative clauses"],
    ["Ước muốn", "It's time, I'd rather & would sooner"],
    ["Giả định", "The subjunctive (suggest that he go)"],
    ["Động từ khuyết thiếu", "Modals for deduction & criticism in the past"],
    ["Câu bị động", "Passive with reporting verbs & infinitives"],
    ["Danh từ hoá", "Nominalisation in formal writing"],
    ["Liên từ", "Discourse markers & cohesion"],
    ["Cấu trúc câu", "Ellipsis & substitution"],
    ["Lượng từ", "Advanced quantifiers: few, a few, little, hardly any"],
    ["Tương lai", "Future in the past (was going to, would)"],
  ],
  C2: [
    ["Đảo ngữ", "Fronting for emphasis"],
    ["Câu chẻ", "Advanced cleft & pseudo-cleft sentences"],
    ["Giả định", "Hypothetical meaning: suppose, supposing, as if"],
    ["Động từ khuyết thiếu", "Fine shades of modality"],
    ["Văn phong", "Hedging & softening in academic English"],
    ["Văn phong", "Formal vs informal grammar choices"],
    ["Mệnh đề", "Complex noun phrases"],
    ["Cấu trúc câu", "Comparative structures: the more … the more"],
    ["Dạng thức động từ", "Verb patterns with changes in meaning"],
    ["Liên từ", "Concession & contrast in advanced writing"],
  ],
};

const slug = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const ROADMAP: RoadmapLesson[] = CEFR_LEVELS.flatMap((level) =>
  RAW[level].map(([group, title]) => ({ id: `${level.toLowerCase()}-${slug(title)}`, level, title, group }))
);

export const lessonsOf = (level: CefrLevel) => ROADMAP.filter((l) => l.level === level);
export const findLesson = (id: string) => ROADMAP.find((l) => l.id === id);

// A quiz opened from the CEFR roadmap: ?lesson=<id>&d=1|2|3 (one lesson, earns stars) or ?level=A1 (level test).
export type Roadmap =
  | { kind: "lesson"; lesson: RoadmapLesson; difficulty: Difficulty }
  | { kind: "level"; level: CefrLevel };

export function parseRoadmap(search: string): Roadmap | null {
  const params = new URLSearchParams(search);
  const lesson = findLesson(params.get("lesson") ?? "");
  const d = Number(params.get("d"));
  if (lesson && (d === 1 || d === 2 || d === 3)) return { kind: "lesson", lesson, difficulty: d };
  const level = params.get("level");
  if (isCefrLevel(level)) return { kind: "level", level };
  return null;
}

/** Score needed to pass a lesson quiz or a level test. */
export const PASS_RATIO = 0.8;
export const passed = (correct: number, total: number) => total > 0 && correct / total >= PASS_RATIO;

// --- Progress ---------------------------------------------------------------
// Stored as a list of records with `id` and `updatedAt`, so backup merge (data-transfer) merges it item by item.

const PROGRESS_KEY = "grammarRoadmap";
interface ProgressRecord { id: string; stars?: number; passed?: boolean; updatedAt: string }

function readProgress(): ProgressRecord[] {
  if (typeof window === "undefined") return [];
  try { return asArray<ProgressRecord>(JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? "[]")); } catch { return []; }
}

function writeRecord(record: ProgressRecord) {
  const rest = readProgress().filter((r) => r.id !== record.id);
  localStorage.setItem(PROGRESS_KEY, JSON.stringify([...rest, record]));
}

export function getStars(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of readProgress()) if (typeof r.stars === "number") out[r.id] = r.stars;
  return out;
}

/** Records a passed lesson quiz; stars never go down. Returns the stars now held. */
export function awardStars(lessonId: string, difficulty: Difficulty): number {
  const current = getStars()[lessonId] ?? 0;
  if (difficulty <= current) return current;
  writeRecord({ id: lessonId, stars: difficulty, updatedAt: new Date().toISOString() });
  return difficulty;
}

const levelKey = (level: CefrLevel) => `level:${level}`;
export function getPassedLevels(): CefrLevel[] {
  return readProgress().filter((r) => r.passed && r.id.startsWith("level:")).map((r) => r.id.slice(6)).filter(isCefrLevel);
}
export function markLevelPassed(level: CefrLevel) {
  writeRecord({ id: levelKey(level), passed: true, updatedAt: new Date().toISOString() });
}

/** A lesson counts as done with at least one star, or when its level test was passed. */
export function isDone(lesson: RoadmapLesson, stars: Record<string, number>, passedLevels: CefrLevel[]) {
  return (stars[lesson.id] ?? 0) > 0 || passedLevels.includes(lesson.level);
}

/** The first lesson not yet done, in roadmap order; null when everything is done. */
export function nextLesson(stars = getStars(), passedLevels = getPassedLevels()): RoadmapLesson | null {
  return ROADMAP.find((l) => !isDone(l, stars, passedLevels)) ?? null;
}

/**
 * The CEFR level the learner is working on in the roadmap (the level of the next lesson,
 * C2 once everything is done); null before any star or passed level test.
 */
export function roadmapLevel(stars = getStars(), passedLevels = getPassedLevels()): CefrLevel | null {
  if (Object.keys(stars).length === 0 && passedLevels.length === 0) return null;
  return nextLesson(stars, passedLevels)?.level ?? "C2";
}

// --- Theory cache -------------------------------------------------------------

const THEORY_KEY = "grammarRoadmapTheory";

export function getLessonTheory(lessonId: string): GrammarTopic | null {
  if (typeof window === "undefined") return null;
  try {
    const all = asArray<GrammarTopic>(JSON.parse(localStorage.getItem(THEORY_KEY) ?? "[]"));
    return all.find((t) => t.id === lessonId) ?? null;
  } catch { return null; }
}

export function saveLessonTheory(topic: GrammarTopic) {
  let all: GrammarTopic[] = [];
  try { all = asArray<GrammarTopic>(JSON.parse(localStorage.getItem(THEORY_KEY) ?? "[]")); } catch { /* replace bad data */ }
  localStorage.setItem(THEORY_KEY, JSON.stringify([...all.filter((t) => t.id !== topic.id), topic]));
}

/** Request sent to /api/grammar-generate for a lesson. */
export const theoryRequest = (lesson: RoadmapLesson) =>
  `${lesson.title} — a CEFR ${lesson.level} grammar lesson. Keep formulas, explanations and examples at ${lesson.level} level.`;

/** Accepts the AI topic only if it has usable rules; the id is forced to the lesson id. */
export function toLessonTheory(lesson: RoadmapLesson, raw: unknown): GrammarTopic | null {
  if (!raw || typeof raw !== "object") return null;
  const rules = asArray<GrammarTopic["rules"][number]>((raw as { rules?: unknown }).rules).filter(
    (r) => r && typeof r.id === "string" && typeof r.name === "string" && typeof r.formula === "string" &&
      typeof r.explanation === "string" && Array.isArray(r.examples)
  );
  if (rules.length === 0) return null;
  return { id: lesson.id, name: lesson.title, rules, createdAt: new Date().toISOString() };
}
