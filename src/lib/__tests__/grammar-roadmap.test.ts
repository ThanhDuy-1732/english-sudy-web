import {
  awardStars, CEFR_LEVELS, roadmapLevel, getPassedLevels, getStars, lessonsOf, markLevelPassed, nextLesson, parseRoadmap, passed,
  ROADMAP, toLessonTheory,
} from "../grammar-roadmap";

beforeEach(() => localStorage.clear());

test("every level has lessons and every lesson id is unique", () => {
  for (const level of CEFR_LEVELS) expect(lessonsOf(level).length).toBeGreaterThanOrEqual(8);
  expect(new Set(ROADMAP.map((l) => l.id)).size).toBe(ROADMAP.length);
  expect(ROADMAP[0].id).toBe("a1-to-be-subject-pronouns");
});

test("stars only go up, and the next lesson skips done ones", () => {
  const [first, second] = lessonsOf("A1");
  expect(nextLesson()).toBe(first);
  expect(awardStars(first.id, 2)).toBe(2);
  expect(awardStars(first.id, 1)).toBe(2);
  expect(getStars()).toEqual({ [first.id]: 2 });
  expect(nextLesson()).toBe(second);
});

test("passing a level test counts its lessons as done", () => {
  markLevelPassed("A1");
  expect(getPassedLevels()).toEqual(["A1"]);
  expect(nextLesson()?.level).toBe("A2");
});

test("progress is a list of records with id and updatedAt, so backup merge handles it", () => {
  awardStars(ROADMAP[0].id, 1);
  const [record] = JSON.parse(localStorage.getItem("grammarRoadmap")!);
  expect(record).toEqual({ id: ROADMAP[0].id, stars: 1, updatedAt: expect.any(String) });
});

test("pass mark is 80%", () => {
  expect(passed(8, 10)).toBe(true);
  expect(passed(7, 10)).toBe(false);
  expect(passed(0, 0)).toBe(false);
});

test("AI theory needs usable rules and takes the lesson id", () => {
  const lesson = ROADMAP[0];
  const rule = { id: "r", name: "Be", formula: "S + be", explanation: "x", examples: ["I am."] };
  expect(toLessonTheory(lesson, { id: "whatever", rules: [rule, { id: 1 }] })).toMatchObject({ id: lesson.id, name: lesson.title, rules: [rule] });
  expect(toLessonTheory(lesson, { rules: [] })).toBeNull();
  expect(toLessonTheory(lesson, "nope")).toBeNull();
});

test("parseRoadmap reads lesson+difficulty or a level", () => {
  expect(parseRoadmap(`?lesson=${ROADMAP[0].id}&d=3`)).toMatchObject({ kind: "lesson", difficulty: 3 });
  expect(parseRoadmap("?lesson=nope&d=1")).toBeNull();
  expect(parseRoadmap(`?lesson=${ROADMAP[0].id}&d=4`)).toBeNull();
  expect(parseRoadmap("?level=B2")).toEqual({ kind: "level", level: "B2" });
  expect(parseRoadmap("?level=D1")).toBeNull();
});

test("roadmapLevel is null before any progress, then the level being worked on", () => {
  localStorage.clear();
  expect(roadmapLevel()).toBeNull();
  awardStars(lessonsOf("A1")[0].id, 1);
  expect(roadmapLevel()).toBe("A1");
  markLevelPassed("A1");
  markLevelPassed("A2");
  expect(roadmapLevel()).toBe("B1");
  for (const level of CEFR_LEVELS) markLevelPassed(level);
  expect(roadmapLevel()).toBe("C2");
});
