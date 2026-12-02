import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callTask } from "@/lib/ai-tasks";
import { parseAiJson } from "@/lib/ai-json";
import { isLearnLang, type LearnLang } from "@/lib/languages";

export const maxDuration = 60;

const MAX_CHARS = 200;

const Schema = z.object({
  uk: z.string().optional(),
  us: z.string().optional(),
  reading: z.string().optional(),
});

const ASK: Record<LearnLang, string> = {
  en: 'Give its IPA transcription between slashes in British ("uk") and American ("us") English. JSON: {"uk": "/.../", "us": "/.../"}',
  zh: 'Give its pinyin with tone marks. JSON: {"reading": "..."}',
  ja: 'Give its reading in hiragana followed by romaji in brackets, e.g. "べんきょう (benkyō)". JSON: {"reading": "..."}',
  ko: 'Give its Revised Romanization. JSON: {"reading": "..."}',
};

/** Phonetic transcription of a word or phrase: IPA (UK + US) for English, pinyin / kana / romanization otherwise. */
export async function POST(req: NextRequest) {
  const body: Partial<{ text: unknown; lang: unknown; disabledProviders: string[] }> | null = await req.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const lang = body?.lang;
  if (!text) return NextResponse.json({ error: "Nhập từ cần xem phiên âm." }, { status: 400 });
  if (text.length > MAX_CHARS) return NextResponse.json({ error: "Tối đa 200 ký tự." }, { status: 400 });
  if (!isLearnLang(lang)) return NextResponse.json({ error: "Ngôn ngữ không được hỗ trợ." }, { status: 400 });

  const prompt = `Text: """${text}"""\n${ASK[lang]}\nReturn ONLY JSON, no explanation.`;
  const ask = (content: string, repair = false) =>
    callTask({ task: "translation", prompt: content, disabledProviders: body?.disabledProviders, repair }).then((r) => r.text);
  try {
    const parsed = await parseAiJson(await ask(prompt), Schema, {
      repair: (err) => ask(`${prompt}\n\nSchema error: ${err}\nReturn valid JSON only.`, true),
    });
    const clean = (value?: string) => (value && value.trim() ? value.trim() : undefined);
    const out = lang === "en" ? { uk: clean(parsed.uk), us: clean(parsed.us) } : { reading: clean(parsed.reading) };
    if (!Object.values(out).some(Boolean)) throw new Error("empty transcription");
    return NextResponse.json(out);
  } catch (error) {
    console.error("Failed to transcribe", error);
    return NextResponse.json({ error: "Không lấy được phiên âm lúc này." }, { status: 503 });
  }
}
