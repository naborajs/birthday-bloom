import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CinematicIntro } from "@/components/birthday/CinematicIntro";
import { advance, GENDERS, LANGUAGES, RELATIONSHIPS, SCRIPT, setConfig, stubObserver } from "./helpers";

const effects = vi.hoisted(() => ({ fireConfetti: vi.fn(), fireStars: vi.fn(), fireCinematicCelebration: vi.fn() }));
vi.mock("@/components/birthday/Confetti", () => ({ useConfetti: () => effects }));
vi.mock("@/components/birthday/FakeChatScene", () => ({
    FakeChatScene: ({ onComplete }: { onComplete: () => void }) => <button onClick={onComplete}>finish chat</button>,
}));
// Scenes swap at once, so the test does not wait for exit animations
vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    stubObserver();
    navigator.vibrate = vi.fn();
});
afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, "vibrate");
});

const combinations = LANGUAGES.flatMap((language) => RELATIONSHIPS.map((relationship) => ({ language, relationship })));

describe("CinematicIntro", () => {
    it.each(combinations)("plays every scene for $relationship in $language", ({ language, relationship }) => {
        setConfig({ language, relationship, name: "Aria", age: 25, gender: "other", animationSpeed: "fast" });
        const onComplete = vi.fn();
        const { container } = render(<CinematicIntro onComplete={onComplete} />);

        advance(19_000);
        expect(container.textContent).toMatch(SCRIPT[language]);
        expect(container.textContent).toContain("25");
        advance(1_000);

        fireEvent.click(screen.getByText("finish chat"));
        advance(9_000);
        expect(container.textContent).toMatch(SCRIPT[language]);

        advance(13_500);
        expect(effects.fireStars).toHaveBeenCalled();
        advance(6_000);
        expect(container.textContent).toContain("Aria");
        expect(effects.fireCinematicCelebration).not.toHaveBeenCalled();

        advance(9_000);
        expect(effects.fireCinematicCelebration).toHaveBeenCalledTimes(1);
        expect(onComplete).not.toHaveBeenCalled();
        advance(20_000);
        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(container).toBeEmptyDOMElement();
    });

    it.each(LANGUAGES)("addresses each gender differently in %s", (language) => {
        for (const relationship of ["partner", "friend"] as const) {
            const texts = GENDERS.map((gender) => {
                setConfig({ language, relationship, gender, age: 0, animationSpeed: "fast" });
                const { container, unmount } = render(<CinematicIntro onComplete={vi.fn()} />);
                advance(15_500);
                const text = container.textContent;
                unmount();
                return text;
            });
            expect(new Set(texts).size).toBe(3);
        }
    });

    it.each(combinations)("greets $relationship without a name in $language", ({ language, relationship }) => {
        setConfig({ language, relationship, name: "", age: 0, animationSpeed: "slow", favoriteColor: "" });
        const { container } = render(<CinematicIntro onComplete={vi.fn()} />);
        advance(26_000);
        fireEvent.click(screen.getByText("finish chat"));
        advance(18_600 + 16_200 + 6_400 + 2_000);
        expect(container.textContent).toMatch(SCRIPT[language]);
        advance(13_000);
        expect(container.textContent).not.toMatch(/undefined|null/);
    });

    it("opens the next scene when the letter is closed early", () => {
        setConfig({ language: "en", name: "Aria", animationSpeed: "fast" });
        render(<CinematicIntro onComplete={vi.fn()} />);
        advance(24_000);
        fireEvent.click(screen.getByText("finish chat"));
        advance(12_300 + 2_500);
        fireEvent.click(screen.getByRole("button", { name: "Reveal All" }));
        fireEvent.click(screen.getByRole("button", { name: /continue celebration/i }));
        expect(screen.queryByRole("button", { name: /continue celebration/i })).toBeNull();
    });

    it.each([
        { language: "en", ordinals: ["1st", "2nd", "3rd", "11th", "21st"], noun: "magical year" },
        { language: "fr", ordinals: ["1re", "2e", "3e", "11e", "21e"], noun: "année" },
        { language: "hi", ordinals: ["पहले", "दूसरे", "तीसरे", "11वें", "21वें"], noun: "खूबसूरत साल" },
    ] as const)("writes the age as a correct ordinal in $language", ({ language, ordinals, noun }) => {
        [1, 2, 3, 11, 21].forEach((age, index) => {
            setConfig({ language, relationship: "friend", name: "Aria", age, animationSpeed: "fast" });
            const { container, unmount } = render(<CinematicIntro onComplete={vi.fn()} />);
            advance(19_000);
            expect(container.textContent).toContain(`${ordinals[index]} ${noun}`);
            unmount();
        });
    });
});
