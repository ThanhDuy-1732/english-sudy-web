"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getLearnedWords, type LearnedWord } from "@/lib/storage";
import { buildRound, isCorrect, pickWords, quizLanguages, quizWords, type QuickQuestion } from "@/lib/vocab-quiz";
import { LANG_INFO, type LearnLang } from "@/lib/languages";
import { useLearningLanguages } from "@/lib/useLearningLanguages";
import { useVoiceSettings } from "@/lib/useVoiceSettings";
import { speakText, voiceHint } from "@/lib/speech-voice";
import { cancelSession, finishSession, startSession } from "@/lib/sessions";
import Segmented from "@/components/Segmented";

const TITLE = { meaning: "Chọn nghĩa đúng", listen: "Nghe rồi gõ từ", recall: "Gõ từ có nghĩa này" };

export default function VocabQuizPage() {
  const [saved, setSaved] = useState<LearnedWord[]>([]);
  const [learning] = useLearningLanguages();
  const [chosenLang, setChosenLang] = useState<LearnLang | null>(null);
  const [questions, setQuestions] = useState<QuickQuestion[]>([]); // empty = start screen
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [wrong, setWrong] = useState<LearnedWord[]>([]);
  const [done, setDone] = useState(false);
  const sessionId = useRef<string | null>(null);
  const { settings } = useVoiceSettings();

  useEffect(() => {
    setSaved(getLearnedWords());
    // A round left halfway is not study time.
    return () => { if (sessionId.current) cancelSession(sessionId.current); };
  }, []);

  // Languages with enough words to quiz; English stays the default when it's one of them.
  const offered = quizLanguages(saved, learning);
  const lang: LearnLang = chosenLang && offered.includes(chosenLang) ? chosenLang : offered.includes("en") ? "en" : offered[0] ?? learning[0] ?? "en";
  const allWords = quizWords(saved, lang);
  const htmlLang = LANG_INFO[lang].htmlLang;
  const face = lang === "en" ? "font-en" : "font-sans";

  const question = done ? undefined : questions[index];
  const correct = question !== undefined && answer !== null && isCorrect(question, answer, allWords, lang);

  const speak = (text: string) => speakText(text, lang, settings);

  // ponytail: iOS may block speech that no tap started; the "Nghe" button covers that.
  useEffect(() => {
    if (question?.kind === "listen") speak(question.word.word);
  }, [question]); // eslint-disable-line react-hooks/exhaustive-deps

  function start(words: LearnedWord[]) {
    if (sessionId.current) cancelSession(sessionId.current);
    sessionId.current = startSession("vocabulary", { source: "quick-quiz" });
    setQuestions(buildRound(words, allWords, Boolean(window.speechSynthesis)));
    setIndex(0);
    setWrong([]);
    setAnswer(null);
    setInput("");
    setDone(false);
  }

  function submit(value: string) {
    if (!question || answer !== null || !value.trim()) return;
    setAnswer(value);
    if (!isCorrect(question, value, allWords, lang)) setWrong((prev) => [...prev, question.word]);
  }

  function next() {
    if (index + 1 >= questions.length) {
      finishSession(sessionId.current!, { totalItems: questions.length, correctItems: questions.length - wrong.length });
      sessionId.current = null;
      setDone(true);
      return;
    }
    setIndex(index + 1);
    setAnswer(null);
    setInput("");
  }

  if (done) {
    return (
      <main className="page">
        <h1 className="page-title mb-2">Kết quả</h1>
        <p className="mb-6 font-display text-5xl font-extrabold tabular-nums text-primary-text">{questions.length - wrong.length}/{questions.length}</p>
        {wrong.length > 0 ? (
          <>
            <h2 className="section-title mb-2">Từ cần xem lại</h2>
            <ul className="mb-6 space-y-2">
              {wrong.map((w) => (
                <li key={w.word} className="panel px-4 py-3">
                  <span lang={htmlLang} className={`${face} text-lg font-semibold text-ink`}>{w.word}</span>
                  <span className="ml-2 text-muted">{w.meaning}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mb-6 text-muted">Đúng hết, làm tốt lắm.</p>
        )}
        <div className="flex flex-wrap gap-3">
          {wrong.length > 0 && <button type="button" onClick={() => start(wrong)} className="btn btn-primary">Làm lại {wrong.length} từ sai</button>}
          <button type="button" onClick={() => start(pickWords(allWords))} className={`btn ${wrong.length > 0 ? "btn-secondary" : "btn-primary"}`}>Lượt mới</button>
          <Link href="/today" className="btn btn-secondary">Về Hôm nay</Link>
        </div>
      </main>
    );
  }

  if (!question) {
    return (
      <main className="page">
        <h1 className="page-title mb-2">Đố nhanh</h1>
        <p className="page-lead mb-6">Tối đa 10 câu từ chính các từ bạn đã lưu, ưu tiên từ đến hạn và từ hay quên.</p>
        <div className="space-y-4">
          {offered.length > 1 && (
            <Segmented
              label="Ngôn ngữ"
              value={lang}
              onChange={(value) => setChosenLang(value as LearnLang)}
              options={offered.map((l) => ({ value: l, label: LANG_INFO[l].native }))}
            />
          )}
          <button type="button" onClick={() => start(pickWords(allWords))} disabled={allWords.length < 4} className="btn btn-primary w-full">
            {allWords.length < 4 ? "Cần ít nhất 4 từ" : "Bắt đầu"}
          </button>
          <Link href="/" className="back-link mt-2">← Từ mới</Link>
        </div>
      </main>
    );
  }

  const { word, kind, options } = question;
  const hint = kind === "listen" ? voiceHint(lang) : null;

  return (
    <main className="page">
      <div className="mb-4 flex justify-between text-sm text-muted">
        <span>{TITLE[kind]}</span>
        <span>{index + 1}/{questions.length}</span>
      </div>

      <div className="postcard mb-6 px-6 py-10 text-center">
        {kind === "meaning" && (
          <>
            <p data-testid="prompt" lang={htmlLang} className={`break-words ${face} text-[2.25rem] font-semibold leading-tight`}>{word.word}</p>
            {word.reading && <p className="mt-1 text-muted">{word.reading}</p>}
          </>
        )}
        {kind === "recall" && <p data-testid="prompt" className="text-2xl font-semibold text-ink">{word.meaning}</p>}
        {kind === "listen" && (
          <>
            <button type="button" onClick={() => speak(word.word)} className="btn btn-secondary">🔊 Nghe</button>
            {hint && <p role="alert" className="mt-2 text-sm text-muted">{hint}</p>}
          </>
        )}
      </div>

      {kind === "meaning" ? (
        <div className="space-y-2">
          {options.map((opt) => {
            const cls = `choice ${answer === null ? "" : opt === word.meaning ? "choice-right" : opt === answer ? "choice-wrong" : "choice-dim"}`;
            return (
              <button key={opt} type="button" onClick={() => submit(opt)} className={cls} disabled={answer !== null && opt !== word.meaning && opt !== answer}>
                {opt}
                {answer !== null && (opt === word.meaning || opt === answer) && (
                  <span className="ml-2 text-sm font-semibold">{opt === word.meaning ? "✓ Đáp án đúng" : "✗ Bạn chọn"}</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            key={index}
            lang={htmlLang}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && submit(input)}
            readOnly={answer !== null}
            className="field min-w-0 flex-1"
            placeholder="Nhập từ..."
            aria-label="Câu trả lời"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
          />
          {answer === null && <button type="button" onClick={() => submit(input)} disabled={!input.trim()} className="btn btn-secondary">Kiểm tra</button>}
        </div>
      )}

      <p role="status" className={`mt-3 text-sm font-medium ${correct ? "text-ok" : "text-margin"}`}>
        {answer === null ? "" : correct ? "Đúng!" : `Sai. Đáp án: ${kind === "meaning" ? word.meaning : word.word}`}
      </p>

      {answer !== null && (
        <button type="button" onClick={next} className="btn btn-primary mt-6 w-full">
          {index + 1 >= questions.length ? "Xem kết quả" : "Tiếp theo"}
        </button>
      )}
    </main>
  );
}
