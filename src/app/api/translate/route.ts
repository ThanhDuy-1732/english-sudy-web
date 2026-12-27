import { NextRequest, NextResponse } from "next/server";
import { callTask } from "@/lib/ai-tasks";
import { parseAiJson } from "@/lib/ai-json";
import { z } from "zod";
import {
  MAX_TRANSLATE_CHARS,
  TONES,
  isTranslateLang,
  parseTranslation,
  type Tone,
  type TranslateLang,
} from "@/lib/translate";

// Vercel: AI providers are tried in turn (25 s each) plus a JSON repair call; 300 s is the Hobby maximum with Fluid compute.
export const maxDuration = 300;

const ResponseSchema = z.object({
  detected: z.string(),
  vietnamese: z.string(),
  results: z
    .array(
      z.object({
        tone: z.string(),
        text: z.string(),
        // The model writes null for fields the prompt tells it to omit; parseTranslation drops them.
        reading: z.string().nullish(),
        note: z.string().nullish(),
        example: z.string().nullish(),
        exampleVi: z.string().nullish(),
      })
    )
    .min(1),
});

const LANGUAGE_NAME: Record<TranslateLang, string> = {
  vi: "Vietnamese",
  en: "English",
  zh: "Simplified Chinese",
  ja: "Japanese",
  ko: "Korean",
};

// Vietnamese and English results must be Latin script: kana, Han or Hangul means the AI echoed the source.
const NON_LATIN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
// Japanese, Korean and Chinese results must contain their own script: a provider that echoes the Vietnamese source
// (Cohere does) would otherwise be shown as a "translation".
const TARGET_SCRIPT: Partial<Record<TranslateLang, RegExp>> = {
  ja: /[\u3040-\u30ff\u3400-\u9fff]/,
  ko: /[\uac00-\ud7af]/,
  zh: /[\u3400-\u9fff]/,
};
const wrongScript = (to: TranslateLang, results: { text: string }[]) => {
  const script = TARGET_SCRIPT[to];
  return script ? results.some((result) => !script.test(result.text)) : results.some((result) => NON_LATIN.test(result.text));
};

const TONE_GUIDE: Record<Tone, string> = {
  casual: "how friends or close family would say it",
  polite: "everyday polite speech",
  formal: "business, official or with strangers you must respect",
};

function buildPrompt(text: string, from: TranslateLang | "auto", to: TranslateLang, tone?: Tone): string {
  const target = LANGUAGE_NAME[to];
  const task =
    from === "auto"
      ? `Detect the language of the text, then translate it into ${target}.`
      : `Translate the text from ${LANGUAGE_NAME[from]} into ${target}.`;
  const reading =
    to === "zh"
      ? 'For "reading": pinyin with tone marks.'
      : to === "ja"
        ? 'For "reading": kana.'
        : to === "ko"
          ? 'For "reading": Revised Romanization.'
          : to === "en"
            ? 'For "reading": the IPA transcription between slashes, e.g. "/ˈmaɪndləs/".'
            : `"reading" is how the SOURCE text is read, only when it is a single word or short phrase (omit it for a full sentence): IPA between slashes for English, e.g. "/ˈmaɪndləs/"; pinyin with tone marks for Chinese; kana for Japanese; Revised Romanization for Korean.`;
  // Into Vietnamese the learner is meeting a foreign word, so the example must show that word, not its translation.
  const example =
    to === "vi"
      ? `one short natural sentence in the language of the source text (never Vietnamese) that uses the source word or phrase exactly as given`
      : `one short natural sentence in ${target} that uses that exact word`;

  return `You are a translator helping a Vietnamese learner.
${task}
Every result "text" must be written in ${target}, never in the source language.

${
    tone
      ? `Produce exactly one translation, tone "${tone}" — ${TONE_GUIDE[tone]}.`
      : `Produce exactly one translation per tone, in this order:
1. "casual" — ${TONE_GUIDE.casual}.
2. "polite" — ${TONE_GUIDE.polite}.
3. "formal" — ${TONE_GUIDE.formal}.`
  }

If the text is a single word or a short phrase, not a full sentence, translate it as a word or phrase, like a dictionary would:
keep its part of speech, never add a subject or verb to turn it into a sentence (e.g. "vô tri" → "mindless", not "I am not knowledgeable.").
For each tone, pick the word or phrase that register would use (slang for casual, the plain word for polite, the formal word for formal).
Only for a single word or short phrase, add to each result "example": ${example},
and "exampleVi": its Vietnamese meaning. For a full sentence, omit both.

Make each natural for the target culture: use honorifics and register correctly for Japanese and Korean, and the 您 vs 你 distinction for Chinese.
${reading}
Each result gets a "note": one sentence in Vietnamese explaining when to use that tone.
Also return "vietnamese": the meaning of the source text in Vietnamese (the text itself if it is already Vietnamese).
Return ONLY JSON, no explanation:
{"detected": "source language code (vi, en, zh, ja or ko)", "vietnamese": "...", "results": [{"tone": "${tone ?? "casual"}", "text": "<${target}>", "reading": "...", "note": "...", "example": "...", "exampleVi": "..."}${tone ? "" : ", …"}]}

Text:
"""
${text}
"""`;
}

export async function POST(req: NextRequest) {
  const body: Partial<{ text: unknown; from: unknown; to: unknown; tone: unknown; provider: string; disabledProviders: string[] }> | null = await req
    .json()
    .catch(() => null);
  const { text, from, to, tone } = body ?? {};

  if (typeof text !== "string" || text.trim() === "") {
    return NextResponse.json({ error: "Nhập nội dung cần dịch." }, { status: 400 });
  }
  if (text.length > MAX_TRANSLATE_CHARS) {
    return NextResponse.json({ error: "Tối đa 1.000 ký tự." }, { status: 400 });
  }
  if (!(from === "auto" || isTranslateLang(from)) || !isTranslateLang(to)) {
    return NextResponse.json({ error: "Ngôn ngữ không được hỗ trợ." }, { status: 400 });
  }
  if (from === to) {
    return NextResponse.json({ error: "Ngôn ngữ nguồn và đích giống nhau." }, { status: 400 });
  }

  if (tone !== undefined && !TONES.some((entry) => entry.tone === tone)) {
    return NextResponse.json({ error: "Sắc thái không hợp lệ." }, { status: 400 });
  }

  const wanted = tone as Tone | undefined;
  const prompt = buildPrompt(text.trim(), from as TranslateLang | "auto", to as TranslateLang, wanted);
  const failed = () => NextResponse.json({ error: "Không dịch được lúc này. Vui lòng thử lại." }, { status: 503 });
  let providerUsed = "";
  const askRaw = (content: string, provider: string | undefined, repair = false, skip: string[] = []) => {
    // The learner typed on or pressed "Huỷ": do not spend another call on this text.
    req.signal.throwIfAborted();
    const disabled = [...(body?.disabledProviders ?? []), ...skip];
    return callTask({ task: "translation", prompt: content, provider, disabledProviders: disabled.length ? disabled : undefined, repair, signal: req.signal }).then((result) => {
      providerUsed = result.providerId;
      return result.text;
    });
  };
  const ask = async (content: string, provider = body?.provider, skip: string[] = []) => {
    const raw = await askRaw(content, provider, false, skip);
    const shaped = await parseAiJson(raw, ResponseSchema, {
      repair: (err) => askRaw(`${content}\n\nSchema error: ${err}\nReturn valid JSON only.`, providerUsed, true),
    });
    const parsed = parseTranslation(shaped);
    // A single-tone request keeps only that tone, whatever else the AI added.
    if (parsed && wanted) parsed.results = parsed.results.filter((result) => result.tone === wanted);
    return parsed && parsed.results.length > 0 ? parsed : null;
  };

  try {
    let parsed = await ask(prompt);
    const fixLanguage = `${prompt}\n\nYour previous answer was not in ${LANGUAGE_NAME[to as TranslateLang]}. Write every "text" in ${LANGUAGE_NAME[to as TranslateLang]}.`;
    // One more try on the same provider (the usual cause is a slip, e.g. opencode paraphrasing in the source language),
    // then a different provider if it is still wrong (Cohere echoes the source every time).
    if (parsed && wrongScript(to as TranslateLang, parsed.results)) parsed = await ask(fixLanguage, providerUsed);
    if (parsed && wrongScript(to as TranslateLang, parsed.results)) parsed = await ask(fixLanguage, undefined, [providerUsed]);
    if (!parsed || wrongScript(to as TranslateLang, parsed.results)) return failed();
    // Only auto-detect can land on the target; a chosen source wins (学生 is the same in zh and ja).
    if (from === "auto" && parsed.detected === to) {
      // `detected` lets the page retry into another language instead of stopping.
      return NextResponse.json({ error: "Ngôn ngữ nguồn và đích giống nhau.", detected: parsed.detected }, { status: 400 });
    }
    return NextResponse.json(parsed, { headers: { "X-Provider-Used": providerUsed } });
  } catch (error) {
    if (req.signal.aborted) return new NextResponse(null, { status: 499 });
    console.error("Failed to translate", error);
    return failed();
  }
}
