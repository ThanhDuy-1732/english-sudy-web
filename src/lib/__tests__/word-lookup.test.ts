import { findLookup, getLookupHistory, saveLookup, toLookupResult, type LookupResult } from "../word-lookup";

const result = (word: string): LookupResult => ({
  word, partOfSpeech: "verb", ipa: { us: "/x/" }, meaning: "nghĩa", usages: [{ context: "", note: "", example: "Ex.", translation: "" }],
  collocations: [], wordFamily: [], mistakes: [], synonyms: [],
});

beforeEach(() => localStorage.clear());

test("toLookupResult trims, drops broken items and needs a meaning plus an example", () => {
  expect(toLookupResult({
    word: " run ", meaning: "chạy", ipa: { uk: " /rʌn/ ", us: "" },
    usages: [{ example: "I run daily." }, { example: "" }, null],
    collocations: ["run a business", 3, "Run a business"], mistakes: [{ wrong: "x" }], wordFamily: [{ form: "runner", pos: "noun" }, {}],
  })).toMatchObject({
    word: "run", ipa: { uk: "/rʌn/", us: undefined }, usages: [{ example: "I run daily." }],
    collocations: ["run a business"], mistakes: [], wordFamily: [{ form: "runner" }], synonyms: [],
  });
  expect(toLookupResult({ word: "run", meaning: "chạy", usages: [] })).toBeNull();
  expect(toLookupResult("nope")).toBeNull();
});

test("history keeps one entry per mode and word, newest first, case-insensitive", () => {
  saveLookup("ielts", "Run", result("run"));
  saveLookup("toeic", "run", result("run"));
  saveLookup("ielts", "run ", result("run"));
  expect(getLookupHistory().map((e) => e.id)).toEqual(["ielts:run", "toeic:run"]);
  expect(findLookup("toeic", "RUN")?.result.word).toBe("run");
  expect(findLookup("speaking", "run")).toBeUndefined();
});
