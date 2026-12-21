// What one AI request was for, as stored for /admin. Summary only: long text, essays and speech are never included.

import { RANDOM_TOPIC } from "./topics";

export const MAX_INPUT = 200;
export const MAX_OUTPUT = 600;

export const AI_USE_LABEL: Record<string, string> = {
  words: "Tạo từ theo chủ đề",
  "words-random": "Tạo từ ngẫu nhiên",
  lookup: "Tra từ",
  translate: "Dịch",
  conversation: "Dịch hội thoại",
  "translate-image": "Dịch ảnh",
  pronounce: "Phát âm",
  "card-sentence": "Thẻ từ: câu ví dụ",
  "card-synonyms": "Thẻ từ: đồng nghĩa",
  "card-fillblank": "Thẻ từ: điền chỗ trống",
  "grade-sentence": "Chấm câu tự đặt",
  "import-words": "Nhập danh sách từ",
  reading: "Tạo bài đọc",
  "vocab-context": "Từ trong ngữ cảnh",
  "grammar-topic": "Tạo chủ đề ngữ pháp",
  "grammar-lesson": "Bài học ngữ pháp",
  "grammar-examples": "Ví dụ ngữ pháp",
  "grammar-exercise": "Bài tập ngữ pháp",
  "exam-item": "Tạo câu hỏi thi",
  "exam-grade": "Chấm câu trả lời",
  "exam-explain": "Giải thích đáp án",
  "write-grade": "Chấm bài viết",
  "write-model": "Bài viết mẫu",
  "write-chart": "Đọc biểu đồ",
  "speak-grade": "Chấm bài nói",
  roleplay: "Hội thoại nhập vai",
  transcribe: "Nhận dạng giọng nói",
};

export interface AiUse { name: string; input?: string; output?: string }

const str = (v: unknown) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");
/** Short text as typed; longer text as its length only. */
const short = (v: unknown) => {
  const s = str(v);
  return s.length > MAX_INPUT ? `(đoạn dài ${s.length} ký tự)` : s;
};
const join = (...parts: unknown[]) => parts.map(str).filter(Boolean).join(" · ").slice(0, MAX_INPUT);
const countWords = (v: unknown) => `${str(v).split(" ").filter(Boolean).length} từ`;
/** Whole items only, so the cut never leaves half a word. */
function list(v: unknown, max: number): string {
  if (!Array.isArray(v)) return "";
  let out = "";
  for (const item of v.map(str).filter(Boolean)) {
    const next = out ? `${out}, ${item}` : item;
    if (next.length > max) break;
    out = next;
  }
  return out;
}

/** The words in a /api/generate-words response: `[{word}]`, or `{concepts:[{words:{en:{word}}}]}` for several languages. */
function generatedWords(data: unknown): string {
  if (Array.isArray(data)) return list(data.map((w) => w?.word), MAX_OUTPUT);
  const concepts = (data as { concepts?: unknown } | null)?.concepts;
  if (!Array.isArray(concepts)) return "";
  return list(concepts.flatMap((c) => Object.values((c?.words ?? {}) as Record<string, { word?: unknown }>).map((w) => w?.word)), MAX_OUTPUT);
}

/** Null for routes that are not listed here: nothing is logged unless someone decided what is safe to keep. */
export function summarizeAiUse(url: string, body: unknown, path: string, data?: unknown): AiUse | null {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const id = path.split("/").filter(Boolean).at(-1) ?? "";
  switch (url) {
    case "/api/generate-words":
      return { name: b.topic === RANDOM_TOPIC ? "words-random" : "words", input: join(b.topic === RANDOM_TOPIC ? "" : short(b.topic), b.level, list(b.langs, 40)), output: generatedWords(data) };
    case "/api/lookup": return { name: "lookup", input: short(b.word) };
    case "/api/translate":
      // Two people talking: keep the languages, not what they said.
      if (path.startsWith("/translate/conversation")) return { name: "conversation", input: `${str(b.from)} → ${str(b.to)}` };
      return { name: "translate", input: short(b.text), output: `${str(b.from)} → ${str(b.to)}` };
    case "/api/translate/image": return { name: "translate-image", input: `→ ${str(b.to)}` };
    case "/api/pronounce": return { name: "pronounce", input: short(b.text) };
    case "/api/generate-sentence": return { name: "card-sentence", input: short(b.word) };
    case "/api/generate-synonyms": return { name: "card-synonyms", input: short(b.word) };
    case "/api/generate-fillblank": return { name: "card-fillblank", input: short(b.word) };
    case "/api/grade-sentence": return { name: "grade-sentence", input: short(b.word) };
    case "/api/generate-batch": return { name: "import-words", input: list(b.words, MAX_INPUT) };
    case "/api/generate-reading": return { name: "reading", input: list(b.words, MAX_INPUT) };
    case "/api/vocab/context": return { name: "vocab-context", input: list(b.words, MAX_INPUT), output: str(b.format) };
    case "/api/grammar-generate":
      // Roadmap lessons send a long fixed prompt; the lesson id says more.
      return path.startsWith("/grammar/roadmap/") ? { name: "grammar-lesson", input: join(id) } : { name: "grammar-topic", input: short(b.request) };
    case "/api/grammar-examples": return { name: "grammar-examples", input: join(short(b.topic), short(b.subRule)) };
    case "/api/grammar-exercise": return { name: "grammar-exercise", input: join(short(b.topic), short(b.subRule)) };
    case "/api/exam/generate-item": return { name: "exam-item", input: join(b.kind, String(b.part ?? ""), b.level, short(b.topic)) };
    case "/api/exam/grade-open": return { name: "exam-grade" };
    case "/api/exam/explain": return { name: "exam-explain" };
    case "/api/write/grade": return { name: "write-grade", input: join(b.kind, id), output: countWords(b.content) };
    case "/api/write/model-answer": return { name: "write-model", input: join(b.kind) };
    case "/api/write/chart": return { name: "write-chart" };
    case "/api/speech/grade": return { name: "speak-grade", input: join(id), output: join(`${Math.round(Number(b.durationSec) || 0)} giây`, countWords(b.transcript)) };
    case "/api/speech/transcribe": return { name: "transcribe" };
    case "/api/speak/roleplay": return { name: "roleplay", input: join(id) };
    default: return null;
  }
}
