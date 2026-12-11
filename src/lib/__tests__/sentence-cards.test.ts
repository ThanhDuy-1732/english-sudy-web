import {
  addSentenceCard, getDueSentenceCards, getSentenceCards, hasSentenceCard, removeSentenceCard, reviewSentenceCard,
  sentenceCardId,
} from "../sentence-cards";
import { getDeletions } from "../deletions";
import { mergeData } from "../data-transfer";

const SOURCE = {
  sentence: " I am a student. ", topicId: "tenses", topicName: "Tenses", ruleId: "be", ruleName: "To be",
  formula: "S + am/is/are", explanation: "States.",
};
// In the past, so a deletion recorded with the real clock comes after the card's last change.
const NOW = new Date("2026-01-10T08:00:00.000Z");
const DAY = 86_400_000;

beforeEach(() => localStorage.clear());

test("a new card is due tomorrow and adding it twice keeps one", () => {
  const card = addSentenceCard(SOURCE, NOW);
  addSentenceCard(SOURCE, NOW);
  expect(getSentenceCards()).toHaveLength(1);
  expect(card).toMatchObject({ id: "tenses/be/I am a student.", sentence: "I am a student." });
  expect(getDueSentenceCards(NOW)).toEqual([]);
  expect(getDueSentenceCards(new Date(NOW.getTime() + DAY))).toHaveLength(1);
});

test("reviewing schedules with FSRS: Quên comes back tomorrow, Dễ much later", () => {
  const later = new Date(NOW.getTime() + DAY);
  const forgot = addSentenceCard(SOURCE, NOW).id;
  const easy = addSentenceCard({ ...SOURCE, sentence: "You are kind." }, NOW).id;
  reviewSentenceCard(forgot, 0, later);
  reviewSentenceCard(easy, 5, later);
  const [a, b] = getSentenceCards();
  expect(a.nextReviewAt).toBe(new Date(later.getTime() + DAY).toISOString());
  expect(Date.parse(b.nextReviewAt) - later.getTime()).toBeGreaterThan(7 * DAY);
  expect(b.stability).toBeGreaterThan(0);
});

test("removing a card records a deletion so a sync does not bring it back", () => {
  const card = addSentenceCard(SOURCE, NOW);
  removeSentenceCard(card.id);
  expect(hasSentenceCard(card.id)).toBe(false);
  expect(getDeletions()[`sentenceCards|${card.id}`]).toMatchObject({ gone: true });

  const other = { app: "english-study", version: 1, exportedAt: NOW.toISOString(), data: { sentenceCards: JSON.stringify([card]) } };
  mergeData(JSON.stringify(other), { sync: true });
  expect(hasSentenceCard(card.id)).toBe(false);
});

test("ids are stable for the same rule and sentence", () => {
  expect(sentenceCardId("t", "r", " Hi. ")).toBe("t/r/Hi.");
});
