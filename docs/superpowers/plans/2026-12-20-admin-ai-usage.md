# Admin AI usage Implementation Plan

**Goal:** show what people do with AI and how long they stay, on `/admin`.
**Spec:** `docs/superpowers/specs/2026-12-20-admin-ai-usage-design.md`. Executed inline in one session.

**Review focus:** long text never leaves the device; AI response body still readable by the caller; cancelled requests are not logged; beacons do not cause 429 on AI calls; a failed log never breaks the feature.

- [x] Task 1 — `src/lib/ai-usage.ts`: `summarizeAiUse(url, body, path, data?) → { name, input?, output? } | null`, `AI_USE_LABEL`; called from `aiFetch`. Test: `src/lib/__tests__/ai-usage.test.ts`.
- [x] Task 2 — `track(kind, name, extra?)`, `/api/track` kinds `use`/`time` with validation; own rate-limit bucket in middleware. Test: `track.test.ts`.
- [x] Task 3 — `UsageTracker` sends visible time on route change / hidden. Test: `UsageTracker.test.tsx`.
- [x] Task 4 — schema, `getUsage(days)`, `getDeviceLog(days, device)`, 90-day purge, admin routes and UI. SQL checked on a throwaway Postgres.
- [x] Task 5 — Settings notice, `CONTEXT.md`, full test/lint/build, browser check.
