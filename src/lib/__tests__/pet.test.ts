import { isBusyPath, isPetOn, petLine, petStatus, setPetOn, PET_EVENT } from "../pet";
import { finishSession, logActivity, startSession, STUDY_FINISHED_EVENT } from "../sessions";

beforeEach(() => localStorage.clear());

test("is on by default, and the switch is remembered and announced", () => {
  const heard = jest.fn();
  window.addEventListener(PET_EVENT, heard);
  expect(isPetOn()).toBe(true);
  setPetOn(false);
  expect(isPetOn()).toBe(false);
  setPetOn(true);
  expect(isPetOn()).toBe(true);
  expect(heard).toHaveBeenCalledTimes(2);
  window.removeEventListener(PET_EVENT, heard);
});

test("wakes up once a study session is finished; looking a word up doesn't count", () => {
  expect(petStatus()).toEqual({ studied: false, due: 0, streak: 0 });
  logActivity("vocabulary", "lookup");
  expect(petStatus().studied).toBe(false);
  finishSession(startSession("review"));
  expect(petStatus()).toMatchObject({ studied: true, streak: 1 });
});

test("finishing a session is announced once", () => {
  const heard = jest.fn();
  window.addEventListener(STUDY_FINISHED_EVENT, heard);
  const id = startSession("grammar");
  finishSession(id);
  finishSession(id);
  expect(heard).toHaveBeenCalledTimes(1);
  window.removeEventListener(STUDY_FINISHED_EVENT, heard);
});

test("talks about thirsty plants first, then the streak, and never scolds with a zero", () => {
  expect(petLine({ studied: false, due: 5, streak: 3 }, 0)).toContain("5 cây");
  expect(petLine({ studied: true, due: 0, streak: 3 }, 0)).toContain("3 ngày");
  for (const pick of [0, 0.5, 0.99]) expect(petLine({ studied: false, due: 0, streak: 0 }, pick)).not.toMatch(/\d/);
});

test.each([
  ["/exam/mock", true], ["/exam/drill/RC5", true], ["/grammar/quiz", true], ["/review", true], ["/write/task/1", true],
  ["/speak/roleplay/cafe", true], ["/admin", true],
  ["/", false], ["/today", false], ["/exam", false], ["/speak", false], ["/speak/history", false], ["/write/result/1", false], ["/grammar", false],
])("stays away from %s: %s", (path, busy) => expect(isBusyPath(path)).toBe(busy));
