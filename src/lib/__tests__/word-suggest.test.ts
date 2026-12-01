import { applySuggestion, englishTail, fold, foldList, suggestFromList } from "../word-suggest";

const list = foldList(["vô tri", "vô tình", "vở", "tri thức", "hợp tác", "hợp tác xã", "đi", "đi học", "tác giả"]);
const words = (text: string) => suggestFromList(list, text).map((item) => item.word);

describe("word-suggest", () => {
  it("folds accents, đ and spacing", () => {
    expect(fold("Đi  Học")).toBe("di hoc");
  });

  it("matches without accents and replaces from the typed tail", () => {
    expect(words("vo tr")).toEqual(["vô tri"]);
    expect(suggestFromList(list, "tôi vo tr")[0]).toEqual({ word: "vô tri", start: 4 });
  });

  it("prefers the longest tail, then exact accents, then shorter words", () => {
    expect(words("hợp tác")).toEqual(["hợp tác xã"]);
    expect(words("vô")).toEqual(["vô tri", "vô tình", "vở"]);
  });

  it("skips one-letter queries and words already typed", () => {
    expect(words("v")).toEqual([]);
    expect(words("đi học")).toEqual([]);
  });

  it("finds the English tail and applies a pick", () => {
    expect(englishTail("I love beaut")).toEqual({ word: "beaut", start: 7 });
    expect(englishTail("xin chào")).toBeNull();
    expect(applySuggestion("I love beaut", { word: "beautiful", start: 7 })).toBe("I love beautiful ");
  });
});
