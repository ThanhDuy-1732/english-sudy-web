import type { Config } from "jest";
import nextJest from "next/jest.js";

// Tests about "today" expect the learners' time zone; CI runners are on UTC.
process.env.TZ = "Asia/Ho_Chi_Minh";

const createJestConfig = nextJest({ dir: "./" });

const config: Config = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  clearMocks: true,
  // Git worktrees in here hold a second copy of the app (and of React).
  modulePathIgnorePatterns: ["<rootDir>/.claude/"],
  testPathIgnorePatterns: ["/node_modules/", "<rootDir>/.claude/"],
};

export default createJestConfig(config);
