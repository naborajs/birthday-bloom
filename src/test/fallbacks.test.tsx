import type { ReactElement, ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CakeCutting } from "@/components/birthday/CakeCutting";
import { EnvelopeLetterScene } from "@/components/birthday/EnvelopeLetterScene";
import { FakeChatScene } from "@/components/birthday/FakeChatScene";
import { FinalSurprise } from "@/components/birthday/FinalSurprise";
import { FloatingElements } from "@/components/birthday/FloatingElements";
import { HeartTree } from "@/components/birthday/HeartTree";
import { MainBirthday } from "@/components/birthday/MainBirthday";
import { advance, LANGUAGES, RELATIONSHIPS, setConfig, stubObserver } from "./helpers";

// Templates are plain data that people edit, so every scene must survive a kit or quote list that was emptied
vi.mock("@/config/emojiKits", async (original) => ({
    ...(await original<typeof import("@/config/emojiKits")>()),
    getTemplateEmojiKit: () => ({ relationship: "family", cursor: [], floating: [], celebration: [], accent: [], signature: [] }),
}));
vi.mock("@/config/templates", async (original) => {
    const actual = await original<typeof import("@/config/templates")>();
    return { ...actual, SPECIAL_QUOTES: { ...actual.SPECIAL_QUOTES, friend: [], family: [] } };
});
vi.mock("@/config/frenchTemplates", async (original) => {
    const actual = await original<typeof import("@/config/frenchTemplates")>();
    return { ...actual, FRENCH_SPECIAL_QUOTES: { ...actual.FRENCH_SPECIAL_QUOTES, friend: [], family: [] } };
});
vi.mock("@/config/bengaliTemplates", async (original) => {
    const actual = await original<typeof import("@/config/bengaliTemplates")>();
    return { ...actual, BENGALI_SPECIAL_QUOTES: { ...actual.BENGALI_SPECIAL_QUOTES, friend: [], family: [] } };
});
vi.mock("@/config/hindiTemplates", async (original) => {
    const actual = await original<typeof import("@/config/hindiTemplates")>();
    return { ...actual, HINDI_SPECIAL_QUOTES: { ...actual.HINDI_SPECIAL_QUOTES, friend: [], family: [] } };
});
vi.mock("@/components/birthday/Confetti", () => ({
    useConfetti: () => ({ dialogCanvas: null, fireConfetti: vi.fn(), fireCannon: vi.fn(), fireStars: vi.fn(), fireCinematicCelebration: vi.fn() }),
}));
vi.mock("@/components/birthday/Cake3D", () => ({ Cake3D: () => null }));
vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

beforeEach(() => { vi.useFakeTimers(); stubObserver(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const textOf = (scene: ReactElement) => { const view = render(scene); advance(1_000); return view.container; };

describe("scenes without template emojis", () => {
    it.each([["partner", "💍"], ["friend", "🍻"], ["family", "🎊"]] as const)("throws built-in emojis for %s", (relationship, emoji) => {
        setConfig({ language: "en", relationship, interests: [], favoriteEmojis: [] });
        vi.spyOn(Math, "random").mockReturnValue(0.3);
        const container = textOf(<MainBirthday />);
        fireEvent.click(screen.getByText("🎂", { selector: "button" }));
        expect(container).toHaveTextContent(emoji);
    });

    it.each([["partner", "💖"], ["friend", "😎"], ["family", "👑"]] as const)("shows a picture for the %s chat", (relationship, avatar) => {
        setConfig({ language: "en", relationship, name: "", photos: [] });
        expect(textOf(<FakeChatScene onComplete={vi.fn()} />)).toHaveTextContent(avatar);
    });

    it.each([["partner", "🧸🧸"], ["friend", "🎉😎"], ["family", "💐💝"]] as const)("signs the %s letter", (relationship, emojis) => {
        setConfig({ language: "en", relationship, name: "Aria" });
        const { container } = render(<EnvelopeLetterScene />);
        const open = container.querySelector<HTMLElement>('button, [role="button"]')!;
        fireEvent.click(open);
        fireEvent.click(open);
        advance(5_000);
        expect(document.body).toHaveTextContent(emojis);
    });

    it.each([["partner", "💖"], ["friend", "✨"]] as const)("lets something float for %s", (relationship, emoji) => {
        setConfig({ language: "en", relationship });
        expect(textOf(<FloatingElements />)).toHaveTextContent(emoji);
    });

    it("shows the final surprise with its memories", () => {
        setConfig({ language: "en", relationship: "family", specialMemories: [{ text: "The lake", image: "https://photos.test/a.jpg" }, { text: "", image: "https://photos.test/b.jpg" }] } as never);
        expect(Array.from(textOf(<FinalSurprise />).querySelectorAll("img"), (image) => image.alt)).toEqual(["The lake"]);
    });
});

describe("scenes without template quotes", () => {
    it.each(LANGUAGES.flatMap((language) => RELATIONSHIPS.map((relationship) => [language, relationship] as const)))("still shows cake wishes in %s for %s", (language, relationship) => {
        setConfig({ language, relationship, name: "", gender: "other" });
        render(<CakeCutting />);
        const button = (index: number) => Array.from(document.querySelectorAll<HTMLButtonElement>("dialog button")).at(index)!;
        fireEvent.click(document.querySelectorAll("button")[0]);
        advance(1_200);
        fireEvent.click(button(1));
        advance(6_000);
        fireEvent.click(button(1));
        advance(2_600);
        const wishes = new Set<string>();
        for (let i = 0; i < 6; i++) { advance(4_200); wishes.add(document.querySelector("dialog")!.textContent!); }
        expect(wishes.size).toBeGreaterThan(2);
        expect([...wishes].join()).not.toContain("undefined");
    });

    it("keeps the tree standing", () => {
        setConfig({ language: "en", relationship: "neighbour", photos: [] } as never);
        vi.stubGlobal("IntersectionObserver", undefined);
        vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 Chrome/140");
        expect(textOf(<HeartTree />).querySelectorAll('[role="button"]')).toHaveLength(12);
        vi.unstubAllGlobals();
    });
});
