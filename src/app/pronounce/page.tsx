"use client";

import { useEffect, useState } from "react";
import { speakCode } from "@/lib/speech-voice";
import { useVoiceSettings } from "@/lib/useVoiceSettings";

// ponytail: device voices via Web Speech; add real recordings (e.g. a dictionary API + IPA) if voices sound off.
const ACCENTS = [
  { code: "en-GB", label: "Anh Anh", flag: "🇬🇧" },
  { code: "en-US", label: "Anh Mỹ", flag: "🇺🇸" },
] as const;

const norm = (code: string) => code.toLowerCase().replace("_", "-");

export default function PronouncePage() {
  const [word, setWord] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const { settings } = useVoiceSettings();

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener?.("voiceschanged", load);
    return () => synth.removeEventListener?.("voiceschanged", load);
  }, []);

  const text = word.trim();

  function speak(code: string, slow = false) {
    if (!text) return;
    speakCode(
      text,
      code,
      { ...settings, rate: slow ? 0.6 : settings.rate },
      { onstart: () => setSpeaking(code), onend: () => setSpeaking(null) }
    );
  }

  return (
    <main className="page">
      <h1 className="page-title mb-2">Phát âm</h1>
      <p className="mb-4 text-sm text-muted">Nhập từ hoặc cụm từ tiếng Anh, nghe giọng Anh Anh và Anh Mỹ.</p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          speak("en-US");
        }}
      >
        <label htmlFor="pronounce-word" className="sr-only">Từ cần đọc</label>
        <input
          id="pronounce-word"
          value={word}
          onChange={(event) => setWord(event.target.value)}
          maxLength={200}
          lang="en"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="vd: schedule, tomato, water"
          className="field mb-4 w-full font-en text-lg"
        />
      </form>

      <ul className="flex flex-col gap-3">
        {ACCENTS.map(({ code, label, flag }) => {
          // No exact voice: the browser would read with whatever English voice it has, so say so.
          const missing = voices.length > 0 && !voices.some((voice) => norm(voice.lang) === norm(code));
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
              {missing && (
                <p role="status" className="mt-2 text-xs text-muted">
                  Máy này chưa có giọng {label}, sẽ đọc bằng giọng tiếng Anh khác. Cài thêm giọng trong cài đặt của máy.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
