// Word suggestions for the translator box: a static Vietnamese list (public/dict/vi.txt, Viet39K) and Datamuse for English.

export interface Suggestion {
  word: string;
  /** Index in the text where the typed part starts; picking the suggestion replaces text from here on. */
  start: number;
}

export const SUGGEST_LIMIT = 6;
const MIN_QUERY = 2;
// Vietnamese words run to 3-4 syllables ("vô tri", "hợp tác xã"); longer tails never match.
const MAX_TOKENS = 3;

/** Lowercase, no diacritics, đ → d, single spaces: "Vô  Tri" and "vo tri" fold to the same key. */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export type FoldedList = [folded: string, word: string][];

export function foldList(words: string[]): FoldedList {
  return words.map((word) => [fold(word), word]);
}

/** Start index of each of the last MAX_TOKENS words, longest tail first. */
function tailStarts(text: string): number[] {
  const starts = [...text.matchAll(/\S+/g)].map((match) => match.index ?? 0);
  return starts.slice(-MAX_TOKENS);
}

/**
 * Dictionary entries that continue the end of the text, ignoring accents ("vo tr" → "vô tri").
 * Tries the longest tail (up to 3 words) first so "hợp tác" suggests "hợp tác xã" before words starting with "tác".
 * Exact-accent matches come first, then shorter words.
 */
export function suggestFromList(list: FoldedList, text: string, limit = SUGGEST_LIMIT): Suggestion[] {
  for (const start of tailStarts(text)) {
    const typed = text.slice(start);
    const key = fold(typed);
    if (key.trim().length < MIN_QUERY) continue;
    const lower = typed.toLowerCase().replace(/\s+/g, " ");
    // ponytail: linear scan of ~38k entries per keystroke (< 5 ms); a sorted index if the list grows past ~500k.
    const hits = list.filter(([folded, word]) => folded.startsWith(key) && word !== lower).map(([, word]) => word);
    if (hits.length === 0) continue;
    hits.sort((a, b) => Number(!a.startsWith(lower)) - Number(!b.startsWith(lower)) || a.length - b.length);
    return hits.slice(0, limit).map((word) => ({ word, start }));
  }
  return [];
}

/** The last word when it is plain English letters, for Datamuse; null otherwise. */
export function englishTail(text: string): Suggestion | null {
  const match = /[A-Za-z][A-Za-z'-]*$/.exec(text);
  if (!match || match[0].length < MIN_QUERY) return null;
  return { word: match[0], start: match.index };
}

export function applySuggestion(text: string, suggestion: Suggestion): string {
  return `${text.slice(0, suggestion.start)}${suggestion.word} `;
}

let viList: Promise<FoldedList> | null = null;

/** Loads the Vietnamese list once per page; a failed load is retried on the next call. */
export function loadViList(): Promise<FoldedList> {
  viList ??= fetch("/dict/vi.txt")
    .then((res) => {
      if (!res.ok) throw new Error(`vi.txt ${res.status}`);
      return res.text();
    })
    .then((body) => foldList(body.split("\n").filter(Boolean)))
    .catch((error: unknown) => {
      viList = null;
      throw error;
    });
  return viList;
}

/** English completions from Datamuse (free, no key); throws offline so the caller can fall back. */
export async function fetchEnglish(text: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const tail = englishTail(text);
  if (!tail) return [];
  const res = await fetch(`https://api.datamuse.com/sug?s=${encodeURIComponent(tail.word)}&max=${SUGGEST_LIMIT}`, { signal });
  if (!res.ok) throw new Error(`datamuse ${res.status}`);
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data)) return [];
  const typed = tail.word.toLowerCase();
  return data
    .map((item) => (item && typeof item === "object" ? (item as { word?: unknown }).word : null))
    .filter((word): word is string => typeof word === "string" && word.toLowerCase() !== typed)
    .map((word) => ({ word, start: tail.start }));
}
