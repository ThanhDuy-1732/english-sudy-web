"use client";

import { useEffect, useState } from "react";
import Segmented from "@/components/Segmented";
import { LANG_INFO, LEARN_LANGS, languagePhrase, type LearnLang } from "@/lib/languages";
import { speakCode } from "@/lib/speech-voice";
import { useVoiceSettings } from "@/lib/useVoiceSettings";

// ponytail: device voices via Web Speech; add real recordings (e.g. a dictionary API + IPA) if voices sound off.
// The first accent is what Enter reads. zh-TW is Taiwan Mandarin, never zh-HK (Cantonese).
const ACCENTS: Record<LearnLang, { code: string; label: string; flag: string }[]> = {
  en: [
    { code: "en-GB", label: "Anh Anh", flag: "🇬🇧" },
    { code: "en-US", label: "Anh Mỹ", flag: "🇺🇸" },
  ],
  zh: [
    { code: "zh-CN", label: "Phổ thông (Đại lục)", flag: "🇨🇳" },
    { code: "zh-TW", label: "Phổ thông (Đài Loan)", flag: "🇹🇼" },
  ],
  ja: [{ code: "ja-JP", label: "Tiếng Nhật", flag: "🇯🇵" }],
  ko: [{ code: "ko-KR", label: "Tiếng Hàn", flag: "🇰🇷" }],
};
const PLACEHOLDER: Record<LearnLang, string> = {
  en: "vd: schedule, tomato, water",
  zh: "vd: 你好, 谢谢, 学习",
  ja: "vd: こんにちは, ありがとう, 勉強",
  ko: "vd: 안녕하세요, 감사합니다, 공부",
};
const LANG_OPTIONS = LEARN_LANGS.map((value) => ({ value, label: LANG_INFO[value].native }));

const norm = (code: string) => code.toLowerCase().replace("_", "-");
const STORAGE_KEY = "pronounceVoices"; // { "en-GB": voiceURI, "ja-JP": voiceURI, … }

export default function PronouncePage() {
  const [lang, setLang] = useState<LearnLang>("en");
  const [word, setWord] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const { settings } = useVoiceSettings();

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    try {
      setChosen(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") ?? {});
    } catch {}
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener?.("voiceschanged", load);
    return () => synth.removeEventListener?.("voiceschanged", load);
  }, []);

  const text = word.trim();
  const voicesOf = (code: string) => voices.filter((voice) => norm(voice.lang) === norm(code));

  function choose(code: string, voiceURI: string) {
    const next = { ...chosen, [code]: voiceURI };
    setChosen(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function speak(code: string, slow = false) {
    if (!text) return;
    speakCode(
      text,
      code,
      { ...settings, rate: slow ? 0.6 : settings.rate },
      { onstart: () => setSpeaking(code), onend: () => setSpeaking(null) },
      { voice: voicesOf(code).find((voice) => voice.voiceURI === chosen[code]) ?? null }
    );
  }

  return (
    <main className="page">
      <h1 className="page-title mb-2">Phát âm</h1>
      <p className="mb-4 text-sm text-muted">Nhập từ hoặc cụm từ {languagePhrase(lang)}, chọn người đọc và nghe.</p>
      <div className="mb-4">
        <Segmented label="Ngôn ngữ" options={LANG_OPTIONS} value={lang} onChange={setLang} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          speak(ACCENTS[lang][0].code);
        }}
      >
        <label htmlFor="pronounce-word" className="sr-only">Từ cần đọc</label>
        <input
          id="pronounce-word"
          value={word}
          onChange={(event) => setWord(event.target.value)}
          maxLength={200}
          lang={LANG_INFO[lang].htmlLang}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={PLACEHOLDER[lang]}
          className={`field mb-4 w-full text-lg ${lang === "en" ? "font-en" : "font-sans"}`}
        />
      </form>

      <ul className="flex flex-col gap-3">
        {ACCENTS[lang].map(({ code, label, flag }) => {
          // No exact voice: the browser falls back to another voice (or stays silent), so say so.
          const options = voicesOf(code);
          const missing = voices.length > 0 && options.length === 0;
          return (
            <li key={code} className="postcard px-4 py-3">
              <div className="flex items-center gap-3">
                <span aria-hidden className="text-2xl">{flag}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{label}</span>
                  <span className="block text-xs text-muted">{code}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={!text}
                  onClick={() => speak(code, true)}
                  aria-label={`Đọc chậm giọng ${label}`}
                >
                  🐢
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!text}
                  onClick={() => speak(code)}
                  aria-label={`Nghe giọng ${label}`}
                  aria-pressed={speaking === code}
                >
                  🔊 Nghe
                </button>
              </div>
              {options.length > 1 && (
                <select
                  aria-label={`Người đọc giọng ${label}`}
                  value={options.some((voice) => voice.voiceURI === chosen[code]) ? chosen[code] : options[0].voiceURI}
                  onChange={(event) => choose(code, event.target.value)}
                  className="field mt-2 w-full text-sm"
                >
                  {options.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name}
                    </option>
                  ))}
                </select>
              )}
              {missing && (
                <p role="status" className="mt-2 text-xs text-muted">
                  Máy này chưa có giọng {label} ({code}), có thể đọc bằng giọng khác hoặc không đọc. Cài thêm giọng trong cài đặt của máy.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
