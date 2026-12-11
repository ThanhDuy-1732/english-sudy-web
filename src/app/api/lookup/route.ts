import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callTask } from "@/lib/ai-tasks";
import { parseAiJson } from "@/lib/ai-json";
import { badJson, readJson } from "@/lib/read-json";
import { isLookupMode, MAX_WORD_CHARS, MODE_INFO, toLookupResult, type LookupMode } from "@/lib/word-lookup";

// Vercel: AI providers are tried in turn plus a JSON repair call.
export const maxDuration = 300;

// Loose on purpose: toLookupResult does the real shaping; this only makes a reply with the wrong shape trigger a repair.
const Schema = z.object({
  word: z.string(),
  meaning: z.string(),
  usages: z.array(z.object({ example: z.string() }).passthrough()).min(1),
}).passthrough();

const FOCUS: Record<LookupMode, string> = {
  ielts: `The learner is preparing for IELTS (target band 6.5–7.5).
"usages": one entry for each context ${JSON.stringify(MODE_INFO.ielts.contexts)}: how the word is used there, with a band 7+ example sentence. If the word does not fit a context, say so in "note" and still give the closest natural example.
"mistakes": errors Vietnamese IELTS candidates make with this word (wrong collocation, preposition, register, countability).`,
  toeic: `The learner is preparing for TOEIC (business English).
"usages": one entry for each context ${JSON.stringify(MODE_INFO.toeic.contexts)}: meaning and use at work, with an example from emails, meetings or announcements. For "Part 5–6 (từ loại)", explain how to pick the right form of the word in a gap, and give a complete example sentence with the right form already in place (no blanks).
"wordFamily": every common form (noun, verb, adjective, adverb, person noun) with its part of speech.
"mistakes": TOEIC traps with this word (wrong word form, confusable words, prepositions).`,
  speaking: `The learner wants to use the word in everyday spoken English.
"usages": one entry for each context ${JSON.stringify(MODE_INFO.speaking.contexts)}: how native speakers actually say it, with a natural conversational example (contractions are fine). For the last context, say whether the word sounds formal, neutral or casual, and give a more casual or more formal alternative.
"mistakes": things that sound unnatural or too bookish when Vietnamese learners say this word.`,
};

function buildPrompt(word: string, mode: LookupMode): string {
  return `Explain the English word or phrase """${word}""" for a Vietnamese learner.
${FOCUS[mode]}
Rules:
- "meaning", "note", "translation" and mistake "note" are in Vietnamese; examples, collocations and synonyms are in English.
- "ipa": IPA between slashes, British ("uk") and American ("us").
- "level": its CEFR level (A1–C2).
- "collocations": 3–6 common collocations. "synonyms": up to 5, closest first.
- "mistakes": 0–3 items, each a wrong English phrase, the correct one and a short Vietnamese note.
- "wordFamily": empty array unless asked for above.
- If the input is misspelt, explain the intended word and put it in "word".
Return ONLY JSON:
{"word":"...","partOfSpeech":"...","ipa":{"uk":"/.../","us":"/.../"},"meaning":"...","level":"B2",
"usages":[{"context":"...","note":"...","example":"...","translation":"..."}],
"collocations":["..."],"wordFamily":[{"form":"...","pos":"noun"}],
"mistakes":[{"wrong":"...","right":"...","note":"..."}],"synonyms":["..."]}`;
}

/** Word lookup for one goal: IELTS, TOEIC or everyday speech. */
export async function POST(req: NextRequest) {
  const json = await readJson<{ word?: unknown; mode?: unknown; disabledProviders?: string[] }>(req);
  if (!json) return badJson();
  const word = typeof json.word === "string" ? json.word.trim() : "";
  if (!word) return NextResponse.json({ error: "Nhập từ cần tra." }, { status: 400 });
  if (word.length > MAX_WORD_CHARS) return NextResponse.json({ error: `Tối đa ${MAX_WORD_CHARS} ký tự.` }, { status: 400 });
  if (!isLookupMode(json.mode)) return NextResponse.json({ error: "Chế độ tra không hợp lệ." }, { status: 400 });

  const prompt = buildPrompt(word, json.mode);
  const ask = (content: string, repair = false) =>
    callTask({ task: "vocab-context", prompt: content, disabledProviders: json.disabledProviders, temperature: 0.3, repair });
  try {
    const first = await ask(prompt);
    const parsed = await parseAiJson(first.text, Schema, {
      repair: (err) => ask(`${prompt}\n\nSchema error: ${err}\nReturn valid JSON only.`, true).then((r) => r.text),
    });
    const result = toLookupResult(parsed);
    if (!result) throw new Error("unusable lookup");
    return NextResponse.json(result, { headers: { "X-Provider-Used": first.providerId } });
  } catch (error) {
    console.error("lookup failed", error);
    return NextResponse.json({ error: "Không tra được lúc này. Vui lòng thử lại." }, { status: 503 });
  }
}
