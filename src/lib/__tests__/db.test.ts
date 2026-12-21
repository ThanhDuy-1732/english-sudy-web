/** @jest-environment node */
// The driver is mocked: each fake client remembers which URL it was made for and runs the next queued behaviour.
const calls: string[] = [];
let behave: Record<string, (() => unknown) | undefined> = {};
jest.mock("@neondatabase/serverless", () => ({
  neon: (url: string) => async () => {
    calls.push(url);
    const fn = behave[url];
    if (fn) return fn();
    return [{ ok: url }];
  },
}));

import { dbFor, dbStatus, getSql, isOutage, resetDbState, withDb } from "../db";

const A = "postgres://a";
const B = "postgres://b";
const quota = () => Object.assign(new Error("Your project has exceeded the quota"), { status: 402 });
const sqlError = () => Object.assign(new Error('syntax error at or near "SELEC"'), { code: "42601" });
const ENV = ["DATABASE_URL", "DATABASE_URL_A", "DATABASE_URL_B", "DB_LOGS", "DB_USERDATA", "USERDATA_FAILOVER"];

beforeEach(() => {
  for (const k of ENV) delete process.env[k];
  process.env.DATABASE_URL_A = A;
  process.env.DATABASE_URL_B = B;
  calls.length = 0;
  behave = {};
  resetDbState();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

const run = (role: "logs" | "userdata") => withDb(role, (sql) => sql`SELECT 1` as unknown as Promise<unknown>);

test("each role uses its own database, logs on B and userdata on A by default", async () => {
  await run("logs");
  await run("userdata");
  expect(calls).toEqual([B, A]);
});

test("DB_LOGS and DB_USERDATA move the roles; the same letter runs one database", async () => {
  process.env.DB_LOGS = "a";
  process.env.DB_USERDATA = "b";
  await run("logs");
  await run("userdata");
  expect(calls).toEqual([A, B]);
  process.env.DB_USERDATA = "a";
  calls.length = 0;
  await run("logs");
  await run("userdata");
  expect(calls).toEqual([A, A]);
});

test("DATABASE_URL is database A when DATABASE_URL_A is empty", async () => {
  delete process.env.DATABASE_URL_A;
  process.env.DATABASE_URL = "postgres://old";
  await run("userdata");
  expect(calls).toEqual(["postgres://old"]);
});

test("without any URL there is no client", async () => {
  delete process.env.DATABASE_URL_A;
  delete process.env.DATABASE_URL_B;
  expect(await getSql("logs")).toBeNull();
  expect(dbFor("logs")).toBeNull();
  await expect(run("logs")).rejects.toThrow("DATABASE_URL not set");
});

test("a role whose database has no URL uses the other one (local dev with only DATABASE_URL)", async () => {
  delete process.env.DATABASE_URL_B;
  await run("logs");
  expect(calls).toEqual([A]);
});

test("logs switches to the other database on HTTP 402 and stays there", async () => {
  behave[B] = () => { throw quota(); };
  await run("logs");
  expect(calls).toEqual([B, A]);
  expect(dbStatus().logs).toMatchObject({ db: "a", configured: "b", covering: true });
  calls.length = 0;
  await run("logs");
  expect(calls).toEqual([A]);
});

test("logs also switches on a network failure", async () => {
  behave[B] = () => { throw new TypeError("fetch failed"); };
  await run("logs");
  expect(calls).toEqual([B, A]);
});

test("a plain SQL error does not switch database", async () => {
  behave[B] = () => { throw sqlError(); };
  await expect(run("logs")).rejects.toThrow("syntax error");
  expect(calls).toEqual([B]);
});

test("userdata does not switch when USERDATA_FAILOVER is off", async () => {
  behave[A] = () => { throw quota(); };
  await expect(run("userdata")).rejects.toThrow("exceeded the quota");
  expect(calls).toEqual([A]);
});

test("userdata switches when USERDATA_FAILOVER=1, without remembering it", async () => {
  process.env.USERDATA_FAILOVER = "1";
  behave[A] = () => { throw quota(); };
  await run("userdata");
  expect(calls).toEqual([A, B]);
  expect(dbStatus().userdata.covering).toBe(false);
});

test("no second try when the other database has no URL", async () => {
  delete process.env.DATABASE_URL_A;
  behave[B] = () => { throw quota(); };
  await expect(run("logs")).rejects.toThrow("exceeded the quota");
  expect(calls).toEqual([B]);
});

test("isOutage tells quota and network errors from SQL errors", () => {
  expect(isOutage(quota())).toBe(true);
  expect(isOutage(new Error("Error connecting to database: fetch failed"))).toBe(true);
  expect(isOutage(Object.assign(new Error("timed out"), { name: "TimeoutError" }))).toBe(true);
  expect(isOutage(sqlError())).toBe(false);
  expect(isOutage(Object.assign(new Error("duplicate key"), { code: "23505" }))).toBe(false);
  expect(isOutage(null)).toBe(false);
});
