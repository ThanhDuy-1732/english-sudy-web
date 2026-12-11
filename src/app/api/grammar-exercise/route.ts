import { callTask } from "@/lib/ai-tasks";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseAiJson } from "@/lib/ai-json";
import { badJson, readJson } from "@/lib/read-json";

// Vercel: AI providers are tried in turn (25 s each) plus a JSON repair call; 300 s is the Hobby maximum with Fluid compute.
export const maxDuration = 300;

const NO_STORE = { "Cache-Control": "no-store" };

const CEFR = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);
// Optional, sent by the CEFR roadmap quizzes (1, 2, 3 stars).
const DIFFICULTY: Record<string, string> = {
  easy: "Difficulty: easy. A short sentence with a clear context; use MCQ with distractors that are clearly wrong.",
  medium: "Difficulty: medium. Prefer fill-in-the-blank; the learner must produce the exact form.",
  hard: "Difficulty: hard. A longer sentence; test an exception, a subtle contrast or a common learner mistake, with plausible distractors.",
};

const ExerciseSchema = z.object({
  type: z.string(),
  question: z.string(),
  options: z.array(z.string()).optional(),
  answer: z.string(),
});

export async function POST(req: NextRequest) {
  const json = await readJson<{
    topic?: string;
    subRule?: string;
    level?: string;
    difficulty?: string;
    provider?: string;
    disabledProviders?: string[];
  }>(req);
  if (!json) return badJson();
  const { topic, subRule, level, difficulty, provider, disabledProviders } = json;

  if (!topic || !subRule) {
    return NextResponse.json({ error: "topic and subRule are required" }, { status: 400, headers: NO_STORE });
  }

  try {
    const prompt = `Create one grammar exercise testing the "${subRule}" rule in ${topic}.
Choose fill-in-the-blank for rules where the correct form is predictable, MCQ for rules with tricky options.
${typeof level === "string" && CEFR.has(level) ? `Use vocabulary and sentence length suitable for a CEFR ${level} learner.\n` : ""}${typeof difficulty === "string" && Object.hasOwn(DIFFICULTY, difficulty) ? `${DIFFICULTY[difficulty]}\n` : ""}
Return ONLY one of these JSON formats (no markdown, no extra text):
Fill-in-the-blank: { "type": "fill", "question": "She ___ to school every day.", "answer": "goes" }
Multiple choice: { "type": "mcq", "question": "Choose the correct form:", "options": ["opt1", "opt2", "opt3", "opt4"], "answer": "correct option" }`;

    const result = await callTask({ task: "grammar-exercise", prompt, provider, disabledProviders });
    const exercise = await parseAiJson(result.text, ExerciseSchema, {
      repair: (err) =>
        callTask({ task: "grammar-exercise", prompt: `${prompt}\n\nSchema error: ${err}\nReturn valid JSON only.`, provider: result.providerId, disabledProviders, repair: true }).then((r) => r.text),
    });

    return NextResponse.json(exercise, {
      headers: { ...NO_STORE, "X-Provider-Used": result.providerId },
    });
  } catch (error) {
    console.error("grammar-exercise failed", error);
    return NextResponse.json(
      { error: "Không thể tạo bài tập lúc này. Vui lòng thử lại." },
      { status: 503, headers: NO_STORE }
    );
  }
}
