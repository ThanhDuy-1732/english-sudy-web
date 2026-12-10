import { exportData, importData, mergeData } from "../data-transfer";
import { deleteLearnedWord, getLearnedWords, saveLearnedWord } from "../storage";
import { deleteCustomTopic, getCustomTopics, saveCustomTopic } from "../custom-topics";
import { getBookmarks, toggleBookmark } from "../grammar-bookmarks";

const word = (text: string) => ({ word: text, meaning: "m", example: "", topic: "t", learnedAt: new Date().toISOString() });
const tick = () => jest.advanceTimersByTime(1000);

beforeEach(() => {
  localStorage.clear();
  jest.useFakeTimers({ now: new Date("2026-12-04T10:00:00Z") });
});
afterEach(() => jest.useRealTimers());

test("a sync merge does not bring back what this device deleted", () => {
  saveLearnedWord(word("Apple"));
  saveCustomTopic("Nấu ăn");
  toggleBookmark("tenses", "past");
  const other = exportData();
  tick();
  deleteLearnedWord("apple");
  deleteCustomTopic("Nấu ăn");
  toggleBookmark("tenses", "past");

  mergeData(other, { sync: true });

  expect(getLearnedWords()).toEqual([]);
  expect(getCustomTopics()).toEqual([]);
  expect(getBookmarks()).toEqual([]);
});

test("a deletion made on another device removes the item here", () => {
  saveLearnedWord(word("apple"));
  saveLearnedWord(word("pear"));
  const before = exportData();
  tick();
  deleteLearnedWord("apple");
  const other = exportData();
  localStorage.clear();
  importData(before);

  mergeData(other, { sync: true });

  expect(getLearnedWords().map((w) => w.word)).toEqual(["pear"]);
});

test("adding an item again after deleting it wins over the old deletion", () => {
  saveLearnedWord(word("apple"));
  saveCustomTopic("Nấu ăn");
  tick();
  deleteLearnedWord("apple");
  deleteCustomTopic("Nấu ăn");
  const other = exportData();
  tick();
  saveLearnedWord(word("apple"));
  saveCustomTopic("Nấu ăn");

  mergeData(other, { sync: true });

  expect(getLearnedWords()).toHaveLength(1);
  expect(getCustomTopics()).toEqual(["Nấu ăn"]);
});

test.each([["merge", mergeData], ["replace", importData]])("restoring a deleted word from a file (%s) survives the next sync", (_name, restore) => {
  saveLearnedWord(word("apple"));
  const file = exportData();
  tick();
  deleteLearnedWord("apple");
  const cloud = exportData();
  tick();

  restore(file);
  expect(getLearnedWords()).toHaveLength(1);
  mergeData(cloud, { sync: true });

  expect(getLearnedWords()).toHaveLength(1);
});

test.each(["[{broken", "null", "{}"])("a sync merge replaces broken local data (%s) with the good copy", (broken) => {
  saveLearnedWord(word("apple"));
  const other = exportData();
  localStorage.setItem("learnedWords", broken);
  mergeData(other, { sync: true });
  expect(getLearnedWords()).toHaveLength(1);
});
