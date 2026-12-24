import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { WISH_TEMPLATES } from "@/config/wishTemplates";
import { EMOTIONAL_LETTERS } from "@/config/templates";
import { getTemplateEmojiKit } from "@/config/emojiKits";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";
import { Balloons } from "@/components/birthday/Balloons";
import { HeartTree } from "@/components/birthday/HeartTree";
import App from "./App";

vi.mock("./utils/telemetry", () => ({
  reportUsageStats: vi.fn(),
}));

describe("Main Entry Point & Cleanup Regressions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the real App component into the DOM without crashing", () => {
    const { container } = render(<App />);
    expect(container.firstChild).not.toBeNull();
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  it("contains no CJK characters or placard icons in wishTemplates", () => {
    const cjkRegex = /[\u4e00-\u9fff]/;
    for (const template of WISH_TEMPLATES) {
      expect(cjkRegex.test(template.icon)).toBe(false);
      expect(template.icon).not.toBe("🪧");
    }
    const un5 = WISH_TEMPLATES.find((t) => t.id === "un5");
    expect(un5?.icon).toBe("🌟");
    const me2 = WISH_TEMPLATES.find((t) => t.id === "me2");
    expect(me2?.icon).toBe("💡");
  });

  it("uses [Your Name] placeholder and grammatical phrasing in EMOTIONAL_LETTERS", () => {
    const familyLetter = EMOTIONAL_LETTERS.family("Alex");
    expect(familyLetter).toContain("[Your Name]");
    expect(familyLetter).not.toContain("Your Family");

    const brotherLetter = EMOTIONAL_LETTERS.brother("Alex");
    expect(brotherLetter).not.toContain("Through every ups and downs");
    expect(brotherLetter).toContain("Through all the ups and downs");
  });

  it("includes gaming interest emojis in getTemplateEmojiKit", () => {
    const baseConfig = useBirthdayStore.getState().config;
    const kit = getTemplateEmojiKit({ ...baseConfig, interests: ["gaming"] });
    expect(kit.signature).toContain("🎮");
    expect(kit.cursor).toContain("🕹️");
  });

  it("generates unique SVG gradient IDs across multiple Balloons and HeartTree instances", () => {
    const { container } = render(
      <>
        <Balloons count={2} />
        <Balloons count={2} />
        <HeartTree />
        <HeartTree />
      </>
    );
    const ids = Array.from(container.querySelectorAll("defs [id]")).map((el) => el.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
