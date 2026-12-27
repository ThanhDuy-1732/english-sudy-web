"use client";

import { reveal } from "@/lib/reveal";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logActivity } from "@/lib/sessions";
import {
  MAX_TRANSLATE_CHARS,
  TONES,
  TRANSLATE_INFO,
  TRANSLATE_LANGS,
  addHistory,
  getHistory,
  getTranslatePair,
  setTranslatePair,
  sharedText,
  type HistoryEntry,
  type TranslateLang,
  type TranslatePair,
  type TranslationResult,
} from "@/lib/translate";
import { TranslationCard } from "@/components/TranslationCard";
import { MicButton } from "@/components/MicButton";
import { PhotoTranslate } from "@/components/PhotoTranslate";
import { useProvider } from "@/contexts/ProviderContext";
import { useApiFetch } from "@/lib/useApiFetch";
import { SUGGEST_LIMIT, applySuggestion, fetchEnglish, fold, loadViList, suggestFromList, type Suggestion } from "@/lib/word-suggest";

// Pause in typing before the text is translated on its own. Every translation is an AI call with a per-minute quota
// (ours and the provider's), so not on each key.
// Every pause costs one request of Groq's daily quota (100 on the free plan, Dec 2026); once it is spent, translations
// fall back to a provider ~3x slower. "Dịch" translates at once.
const AUTO_TRANSLATE_MS = 1500;
// Another language for a text that is already translated: a deliberate pick, no typing to wait for.
const CHANGE_LANGUAGE_MS = 300;

const requestKey = (text: string, pair: TranslatePair) => `${pair.from}|${pair.to}|${text.trim()}`;

export default function TranslatePage() {
  // localStorage is read in effects only: server HTML renders the defaults, hydration then applies the stored pair.
  const [pair, setPair] = useState<TranslatePair>({ from: "auto", to: "en" });
  const [text, setText] = useState("");
  // "auto" (while typing) stays quiet: no cancel button, nothing disabled, no layout jump.
  const [loading, setLoading] = useState<false | "auto" | "manual">(false);
  const [error, setError] = useState<string | null>(null);
  const [detected, setDetected] = useState<TranslateLang | null>(null);
  const [vietnamese, setVietnamese] = useState("");
  const [results, setResults] = useState<TranslationResult[]>([]);
  // The pair the shown results came from: the selectors can change before the next translation.
  const [resultPair, setResultPair] = useState<TranslatePair>(pair);
  // The source text behind the shown results, for "more tones" (the textarea may have been edited since).
  const [resultText, setResultText] = useState("");
  const [moreLoading, setMoreLoading] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const { fetchWithProvider } = useApiFetch();
  const abortRef = useRef<AbortController | null>(null);
  // The last text + pair sent (or restored), so typing does not send the same thing twice.
  const requested = useRef("");
  // History entry written while typing: it is replaced as the sentence grows, instead of keeping every half sentence.
  const draft = useRef<{ id: string; text: string; to: TranslateLang } | null>(null);
  const resultsRef = useRef<HTMLElement>(null);
  // Set by a new translation only, so "Gần đây" and "more tones" do not jump the page.
  const scrollPending = useRef(false);
  useEffect(() => {
    if (!scrollPending.current || results.length === 0) return;
    scrollPending.current = false;
    reveal(resultsRef.current);
  }, [results]);
  // Photos need Gemini (the only provider that reads images); without its key the button is hidden.
  const canReadPhotos = useProvider().availableProviders.some((provider) => provider.id === "gemini");

  useEffect(() => {
    const stored = getTranslatePair();
    setPair(stored);
    setHistory(getHistory());
    // Opened from the phone's share sheet: translate what was shared, then drop the query so a reload doesn't repeat it.
    const shared = sharedText(new URLSearchParams(window.location.search));
    if (window.location.search) window.history.replaceState(null, "", window.location.pathname);
    if (shared) {
      setText(shared);
      void translateText(shared, stored);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount
  }, []);

  // Translate while typing, and again when the languages change.
  useEffect(() => {
    if (!text.trim() || text.length > MAX_TRANSLATE_CHARS) return;
    const timer = setTimeout(() => {
      if (requested.current !== requestKey(text, pair)) void translateText(text, pair, true);
    }, text === resultText ? CHANGE_LANGUAGE_MS : AUTO_TRANSLATE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- translateText is new on every render
  }, [text, pair]);

  // English source → Datamuse (the Vietnamese list when offline); Vietnamese or accented text → the Vietnamese list;
  // "Tự nhận" with plain letters could be either, so both are mixed. zh/ja/ko have no list.
  useEffect(() => {
    const from = pair.from;
    if (!text.trim() || from === "zh" || from === "ja" || from === "ko") {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const vi = () => loadViList().then((list) => suggestFromList(list, text));
    const timer = setTimeout(async () => {
      let found: Suggestion[];
      try {
        if (from === "en") found = await fetchEnglish(text, controller.signal).catch(vi);
        else if (from === "vi" || /[^\x00-\x7f]/.test(text)) found = await vi();
        else {
          const [viWords, enWords] = await Promise.all([vi().catch(() => []), fetchEnglish(text, controller.signal).catch(() => [])]);
          const mixed = [...viWords.slice(0, 3), ...enWords, ...viWords.slice(3)];
          found = mixed.filter((item, index) => mixed.findIndex((other) => other.word === item.word) === index).slice(0, SUGGEST_LIMIT);
        }
      } catch {
        found = [];
      }
      if (!controller.signal.aborted) setSuggestions(found);
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, pair.from]);

  function changeText(value: string) {
    setText(value);
    if (value.trim()) return;
    abortRef.current?.abort();
    requested.current = "";
    draft.current = null;
    setResults([]);
    setError(null);
  }

  function pickSuggestion(suggestion: Suggestion) {
    setText(applySuggestion(text, suggestion));
    textRef.current?.focus();
  }

  const overLimit = text.length > MAX_TRANSLATE_CHARS;

  function swap() {
    if (pair.from === "auto") return;
    // The box now holds the other language, so continue from the translation when it is the one on screen.
    if (results.length > 0 && requestKey(text, pair) === requestKey(resultText, resultPair)) {
      setText((results.find((result) => result.tone === "polite") ?? results[0]).text);
    }
    setPair({ from: pair.to, to: pair.from });
  }

  type Fetched = { error: string; detected?: TranslateLang } | { data: { detected: TranslateLang; vietnamese: string; results: TranslationResult[] } };

  // The server picks the provider (translation prefers the fastest one) and leaves the learner's choice alone.
  async function fetchTranslation(value: string, from: TranslatePair["from"], to: TranslateLang, tone?: "polite", signal?: AbortSignal): Promise<Fetched> {
    const generic = "Không dịch được lúc này. Vui lòng thử lại.";
    try {
      const res = await fetchWithProvider("/api/translate", { text: value, from, to, ...(tone && { tone }) }, { signal }, { auto: true });
      const data = (await res.json()) as {
        error?: string;
        detected?: TranslateLang;
        vietnamese?: string;
        results?: TranslationResult[];
      };
      if (!res.ok || !data.results || !data.detected) return { error: data.error ?? generic, detected: data.detected };
      return { data: { detected: data.detected, vietnamese: data.vietnamese ?? "", results: data.results } };
    } catch {
      return { error: generic };
    }
  }

  function showTranslation(value: string, used: TranslatePair, data: { detected: TranslateLang; vietnamese: string; results: TranslationResult[] }, auto = false) {
    setDetected(data.detected);
    setVietnamese(data.vietnamese);
    setResults(data.results);
    setResultPair(used);
    setResultText(value);
    setTranslatePair(used);
    // Without diacritics: "xin cha" growing into "xin chào" is the same sentence.
    const grown = draft.current?.to === used.to && fold(value).startsWith(fold(draft.current.text)) ? draft.current : null;
    const id = grown?.id ?? globalThis.crypto?.randomUUID?.() ?? `tr_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    draft.current = auto ? { id, text: value.trim(), to: used.to } : null;
    addHistory({
      id,
      from: used.from,
      to: used.to,
      text: value,
      translation: data,
      at: new Date().toISOString(),
    });
    setHistory(getHistory());
    if (!grown) logActivity("translation", "translate");
  }

  // Only the polite tone first (~2 s); casual and formal take ~2x longer and most phrases never need them.
  async function translateText(value: string, used: TranslatePair = pair, auto = false) {
    if (!value.trim()) return;
    if (value.length > MAX_TRANSLATE_CHARS) {
      setError("Tối đa 1.000 ký tự.");
      return;
    }
    // A newer text replaces the one still being translated.
    abortRef.current?.abort();
    requested.current = requestKey(value, used);
    setLoading(auto ? "auto" : "manual");
    setError(null);
    const { signal } = (abortRef.current = new AbortController());
    let fetched = await fetchTranslation(value, used.from, used.to, "polite", signal);
    // "Tự nhận" found the text is already in the target language (English shared into auto → en): translate it
    // into Vietnamese instead, or into English when the text is Vietnamese.
    if (!signal.aborted && "error" in fetched && used.from === "auto" && fetched.detected === used.to) {
      used = { from: "auto", to: used.to === "vi" ? "en" : "vi" };
      setPair(used);
      requested.current = requestKey(value, used);
      fetched = await fetchTranslation(value, used.from, used.to, "polite", signal);
    }
    if (signal.aborted) {
      // Cancelled, or replaced by a newer text: nothing to report.
    } else if ("error" in fetched) setError(fetched.error);
    else {
      scrollPending.current = !auto;
      showTranslation(value, used, fetched.data, auto);
    }
    if (abortRef.current?.signal === signal) setLoading(false);
  }

  async function showAllTones() {
    if (moreLoading || !resultText) return;
    setMoreLoading(true);
    setError(null);
    const current = requested.current;
    const fetched = await fetchTranslation(resultText, resultPair.from, resultPair.to);
    if (requested.current !== current) {
      // The learner typed on meanwhile: a newer translation is shown or on its way.
    } else if ("error" in fetched) setError(fetched.error);
    else showTranslation(resultText, resultPair, fetched.data);
    setMoreLoading(false);
  }

  function onSpoken(spoken: string) {
    setText(spoken);
    void translateText(spoken);
  }

  function restore(entry: HistoryEntry) {
    abortRef.current?.abort();
    requested.current = requestKey(entry.text, entry);
    draft.current = null;
    setText(entry.text);
    setPair({ from: entry.from, to: entry.to });
    setDetected(entry.translation.detected);
    setVietnamese(entry.translation.vietnamese);
    setResults(entry.translation.results);
    setResultPair({ from: entry.from, to: entry.to });
    setResultText(entry.text);
    setError(null);
  }

  return (
    <main className="page">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="page-title">Dịch</h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/translate/phrases" className="chip">
            Sổ câu du lịch
          </Link>
          <Link href="/translate/conversation" className="chip">
            Hội thoại hai chiều
          </Link>
        </div>
      </div>

      <section aria-label="Ngôn ngữ" className="mb-4 flex flex-wrap items-center gap-2">
        <select
          aria-label="Ngôn ngữ nguồn"
          value={pair.from}
          onChange={(event) =>
            setPair((prev) => {
              const from = event.target.value as TranslatePair["from"];
              // Picking the target language as the source swaps the pair instead of allowing vi→vi.
              if (from !== prev.to) return { ...prev, from };
              return { from, to: prev.from !== "auto" ? prev.from : from === "vi" ? "en" : "vi" };
            })
          }
          className="field w-auto"
        >
          <option value="auto">Tự nhận</option>
          {TRANSLATE_LANGS.map((lang) => (
            <option key={lang} value={lang}>
              {TRANSLATE_INFO[lang].label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={swap}
          disabled={pair.from === "auto"}
          aria-label="Đảo chiều"
          className="chip disabled:opacity-40"
        >
          ⇄
        </button>
        <select
          aria-label="Ngôn ngữ đích"
          value={pair.to}
          onChange={(event) =>
            setPair((prev) => {
              const to = event.target.value as TranslateLang;
              return to === prev.from ? { from: prev.to, to } : { ...prev, to };
            })
          }
          className="field w-auto"
        >
          {TRANSLATE_LANGS.map((lang) => (
            <option key={lang} value={lang}>
              {TRANSLATE_INFO[lang].label}
            </option>
          ))}
        </select>
      </section>

      <textarea
        ref={textRef}
        aria-label="Nội dung cần dịch"
        value={text}
        onChange={(event) => changeText(event.target.value)}
        rows={4}
        maxLength={MAX_TRANSLATE_CHARS + 200}
        className="field mb-2 w-full"
        placeholder="Nhập nội dung cần dịch…"
      />
      {suggestions.length > 0 && (
        <div role="group" aria-label="Gợi ý từ" className="mb-2 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button key={suggestion.word} type="button" onClick={() => pickSuggestion(suggestion)} className="chip font-en">
              {suggestion.word}
            </button>
          ))}
        </div>
      )}
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className={`text-xs tabular-nums ${overLimit ? "text-margin" : "text-muted"}`}>{text.length}/1.000{loading === "auto" && " · Đang dịch…"}</p>
        <MicButton language={pair.from} onText={onSpoken} onError={setError} disabled={loading === "manual"} />
      </div>

      <button
        type="button"
        onClick={() => void translateText(text)}
        disabled={!text.trim() || overLimit || loading === "manual"}
        className="btn btn-primary mb-4 w-full"
      >
        {loading === "manual" ? "Đang dịch…" : "Dịch"}
      </button>
      {loading === "manual" && <button type="button" onClick={() => abortRef.current?.abort()} className="btn btn-secondary mb-4 w-full">Huỷ</button>}
      <p role="status" className="sr-only">{!loading && results.length > 0 ? "Đã có bản dịch" : ""}</p>

      {canReadPhotos && <PhotoTranslate to={pair.to} />}

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-margin/30 bg-margin/10 px-4 py-3 text-sm text-ink">
          {error}
        </p>
      )}

      {results.length > 0 && (
        <section ref={resultsRef} aria-label="Kết quả" className="mb-6 scroll-mt-20">
          {resultPair.from === "auto" && detected && (
            <p className="mb-3 text-sm text-muted">Đã nhận: {TRANSLATE_INFO[detected].label}</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {results.map((result) => (
              <TranslationCard
                key={`${resultText}-${resultPair.to}-${result.tone}-${result.text}`}
                result={result}
                to={resultPair.to}
                vietnamese={vietnamese}
                source={detected ? { text: resultText, lang: resultPair.from === "auto" ? detected : resultPair.from } : undefined}
              />
            ))}
          </div>
          {results.length < TONES.length && (
            <button type="button" onClick={() => void showAllTones()} disabled={moreLoading} className="chip mt-3">
              {moreLoading ? "Đang tải…" : "Xem thêm sắc thái (thân mật, trang trọng)"}
            </button>
          )}
        </section>
      )}

      {history.length > 0 && (
        <section aria-label="Gần đây">
          <h2 className="section-title mb-2">Gần đây</h2>
          <ul className="panel divide-y divide-rule p-0">
            {history.map((entry) => {
              const source = entry.from === "auto" ? entry.translation.detected : entry.from;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => restore(entry)}
                    className="block w-full px-4 py-3 text-left hover:bg-primary/5"
                  >
                    <span
                      lang={TRANSLATE_INFO[source].htmlLang}
                      className={`block truncate ${source === "en" || source === "vi" ? "font-en" : "font-sans"}`}
                    >
                      {entry.text}
                    </span>
                    <span className="text-xs text-muted">
                      {TRANSLATE_INFO[source].label} → {TRANSLATE_INFO[entry.to].label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
