import { describe, expect, it } from "vitest";
import { matchGlob } from "../../.github/scripts/match-glob.js";

describe("PR triage label globs", () => {
  it.each([
    ["docs/guide.md", "docs/**/*"],
    ["docs/setup/linux/guide.md", "docs/**/*"],
    [".github/labeler.yml", ".github/**/*"],
    ["src/utils/dateUtils.ts", "src/utils/**/*"],
    ["src/file.test.ts", "src/**/*.test.ts"],
    ["src/test/file.test.ts", "src/**/*.test.ts"],
    ["guide.md", "*.md"],
  ])("matches %s against %s", (path, pattern) => {
    expect(matchGlob(path, pattern)).toBe(true);
  });

  it.each([
    ["docs-old/a.md", "docs/**/*"],
    ["docs/a.md", "*.md"],
    ["src/fileXtest.ts", "src/**/*.test.ts"],
    ["xgithub/config", ".github/**/*"],
    ["src/sub/a.css", "src/*.css"],
  ])("rejects %s against %s", (path, pattern) => {
    expect(matchGlob(path, pattern)).toBe(false);
  });
});
