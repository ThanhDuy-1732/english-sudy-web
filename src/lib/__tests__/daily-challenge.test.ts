import { getDailyChallenge, setDailyComplete } from "../daily-challenge";

beforeEach(() => { localStorage.clear(); jest.useFakeTimers(); jest.setSystemTime(new Date("2026-07-16T08:00:00.000Z")); });
afterEach(() => jest.useRealTimers());

test("returns no challenge before completion", () => expect(getDailyChallenge()).toBeNull());
test("stores today's challenge", () => { setDailyComplete(["hello", "world"]); expect(getDailyChallenge()).toMatchObject({ date: "2026-07-16", words: ["hello", "world"], completed: true }); });
