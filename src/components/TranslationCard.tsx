"use client";

import { useState } from "react";
import { saveLearnedWord } from "@/lib/storage";
import { speakCode } from "@/lib/speech-voice";
import { useVoiceSettings } from "@/lib/useVoiceSettings";
import { TONES, TRANSLATE_INFO, isSeedable, type TranslationResult, type TranslateLang } from "@/lib/translate";
import { normalizeAnswer } from "@/lib/answer-match";
import { isLearnLang } from "@/lib/languages";

/** One tone of a translation: the phrase, its reading, when to use it, playback, copy, and "Gieo vào vườn" (into Vietnamese: "Gieo từ gốc"). */
export function TranslationCard({
  result,
  to,
  vietnamese,
  source,
}: {
  result: TranslationResult;
  to: TranslateLang;
  vietnamese: string;
  /** What was translated; needed to save the original word when the translation is Vietnamese. */
  source?: { text: string; lang: TranslateLang };
}) {
  const { settings } = useVoiceSettings();
  const [status, setStatus] = useState<string | null>(null);
  const [saved, setSaved] = useState<"new" | "exists" | null>(null);
  const info = TRANSLATE_INFO[to];
  const toneLabel = TONES.find((tone) => tone.tone === result.tone)?.label ?? result.tone;

  // Into Vietnamese the word worth keeping is the original one; reading and example then describe it.
  const original = to === "vi" && source && isLearnLang(source.lang) ? { text: source.text.trim().replace(/[.,;:。，、]+$/, ""), lang: source.lang } : null;
  const canSeedOriginal = original !== null && isSeedable(original.text, original.lang);
  // Older history entries have a Vietnamese example here: keep only one that shows the original word.
  const example =
    original && !normalizeAnswer(result.example ?? "", original.lang).includes(normalizeAnswer(original.text, original.lang)) ? undefined : result.example;
  const exampleLang = original?.lang ?? to;
  const seed = canSeedOriginal ? { word: original.text, lang: original.lang } : isLearnLang(to) ? { word: result.text, lang: to } : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.text);
      setStatus("Đã chép");
    } catch {
      setStatus("Không chép được");
    }
    window.setTimeout(() => setStatus(null), 2000);
  }

  function save() {
    if (!seed) return;
    let added: boolean;
    try {
      added = saveLearnedWord({
        word: seed.word,
        meaning: vietnamese || result.text,
        example: example ?? "",
        topic: "Dịch",
        learnedAt: new Date().toISOString(),
        lang: seed.lang,
        reading: result.reading,
      });
    } catch {
      setStatus("Không lưu được");
      return;
    }
    setSaved(added ? "new" : "exists");
  }

  return (
    <article className="postcard flex flex-col px-5 pb-4 pt-4">
      <div className="flex items-center justify-between text-sm text-muted">
        {toneLabel}
        <span lang={info.htmlLang} className="font-sans text-xs font-semibold text-primary-text">
          {info.short}
        </span>
      </div>
      <p
        lang={info.htmlLang}
        className={`pt-[1.5px] break-words text-2xl font-semibold leading-snug [overflow-wrap:anywhere] ${
          to === "en" || to === "vi" ? "font-en" : "font-sans"
        }`}
      >
        {result.text}
      </p>
      {canSeedOriginal ? (
        <p className="mt-1 text-sm text-muted">
          <span lang={TRANSLATE_INFO[original.lang].htmlLang} className={`font-semibold text-ink ${original.lang === "en" ? "font-en" : "font-sans"}`}>
            {original.text}
          </span>{" "}
          {result.reading}
        </p>
      ) : (
        to !== "vi" && result.reading && <p className="mt-1 text-sm text-muted">{result.reading}</p>
      )}
      {example && (
        <p className="mt-2 text-sm leading-relaxed">
          <span lang={TRANSLATE_INFO[exampleLang].htmlLang} className={exampleLang === "en" ? "font-en italic text-ink/80" : "font-sans text-ink/80"}>
            {example}
          </span>
          {result.exampleVi && <span className="block text-muted">{result.exampleVi}</span>}
        </p>
      )}
      <p className="mt-2 text-sm leading-relaxed text-muted">{result.note}</p>
      {original && !canSeedOriginal && (
        <p className="mt-2 text-sm text-muted">Câu dài khó ôn. Muốn gieo, hãy dịch riêng từ hoặc cụm bạn cần nhớ.</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => speakCode(result.text, info.voice, settings)}
          aria-label="Đọc to"
          className="chip"
        >
          🔊
        </button>
        <button type="button" onClick={copy} aria-label="Sao chép" className="chip">
          ⧉
        </button>
        {status && (
          <span role="status" className="text-xs text-muted">
            {status}
          </span>
        )}
        {seed && (
          <button type="button" onClick={save} disabled={saved !== null} className="btn btn-secondary ml-auto text-sm disabled:opacity-60">
            {saved === "new" ? "Đã gieo" : saved === "exists" ? "Đã có trong vườn" : canSeedOriginal ? "Gieo từ gốc" : "Gieo vào vườn"}
          </button>
        )}
      </div>
    </article>
  );
}
