import { NextRequest, NextResponse } from "next/server";
import { EXPLAIN_VI } from "@/lib/explain-vi";
import { gradeStream } from "@/lib/grade-stream";
import { buildWritingAnchorBlock } from "@/lib/grading/anchors";
import { z } from "zod";
import { badJson, readJson } from "@/lib/read-json";

// Vercel: AI providers are tried in turn (25 s each) plus a JSON repair call; 300 s is the Hobby maximum with Fluid compute.
export const maxDuration = 300;

const GRADING_PROVIDER = process.env.GRADING_PROVIDER;
const GRADING_OPTS = { temperature: 0.2 } as const;

const WritingFeedbackSchema = z.object({
  bands: z.object({
    task: z.number().min(0).max(9),
    coherence: z.number().min(0).max(9),
    lexical: z.number().min(0).max(9),
    grammar: z.number().min(0).max(9),
  }),
  overall: z.number().min(0).max(9),
  wordCount: z.number(),
  annotations: z
    .array(
      z.object({
        excerpt: z.string(),
        issue: z.string(),
        category: z.enum(["grammar", "vocab", "cohesion", "task", "style"]),
        suggestion: z.string(),
      })
    )
    .max(8),
  nextFocus: z.string(),
});

export async function POST(req: NextRequest) {
  const json = await readJson<Record<string, any>>(req);
  if (!json) return badJson();
  const { kind, prompt: taskPrompt, content, chartData } = json;

  if (!content || typeof content !== "string") {
    return NextResponse.json({ error: "content is required" }, { status: 400 });
  }

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const taskLabel = kind === "ielts_task1" ? "IELTS Writing Task 1" : "IELTS Writing Task 2";

  const anchorBlock = buildWritingAnchorBlock();
  const prompt = `You are an IELTS examiner grading ${taskLabel}.

Calibration examples (do not grade these, use them as reference points only):
${anchorBlock}

Task prompt: ${taskPrompt}
${chartData ? `Chart/graph data: ${JSON.stringify(chartData)}` : ""}

Student's essay (${wordCount} words):
"""${content}"""

Grading rules:
- Score Task Achievement/Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy on 0-9 scale.
- overall = average of the 4 bands, rounded to nearest 0.5.
- annotations: quote VERBATIM from the student's text in "excerpt". Max 6 annotations.
- For categories "grammar", "vocab" and "style": "excerpt" is the student's whole sentence and "suggestion" is ONLY that whole sentence rewritten correctly, with no comments. At most one such annotation per sentence: fix all its errors together and name them in "issue".
${chartData ? `- Check every figure, trend and comparison the student gives against the chart data. Annotate each one that is wrong with category "task", giving the correct figure in "suggestion".\n` : ""}
- nextFocus: ONE specific skill for the student to improve next.
- Write "issue" and "nextFocus", and the "suggestion" of "cohesion" and "task" annotations, ${EXPLAIN_VI}. "excerpt" and every rewritten sentence stay in English.
- Be strict. A band 6 response must not be called band 7.

Return ONLY JSON:
{
  "bands": {"task": 0-9, "coherence": 0-9, "lexical": 0-9, "grammar": 0-9},
  "overall": 0-9,
  "wordCount": ${wordCount},
  "annotations": [{"excerpt": "exact quote", "issue": "...", "category": "grammar|vocab|cohesion|task|style", "suggestion": "..."}],
  "nextFocus": "..."
}`;

  // The band 8 model answer is the longest part of the output; /api/write/model-answer writes it separately.
  return gradeStream({
    task: "writing-grade",
    prompt,
    schema: WritingFeedbackSchema,
    temperature: GRADING_OPTS.temperature,
    repairPrompt: (err) => `${prompt}\n\nSchema error: ${err}\nReturn valid JSON only.`,
  });
}
