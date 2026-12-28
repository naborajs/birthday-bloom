import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HighlightedText } from "@/components/birthday/HighlightedText";
import { PasswordUnlock } from "@/components/birthday/PasswordUnlock";
import { SoundToggle } from "@/components/birthday/SoundToggle";
import { useStoryVariants } from "@/features/cinematic-story/animations/dynamicVariants";
import { SpecialMessage } from "@/features/cinematic-story/scenes/SpecialMessage";
import { advance, GENDERS, LANGUAGES, RELATIONSHIPS, SCRIPT, setConfig } from "./helpers";

const sounds = vi.hoisted(() => ({ playType: vi.fn(), playWhoosh: vi.fn(), playReveal: vi.fn(), playBoom: vi.fn(), setBgVolume: vi.fn(), setMuted: vi.fn() }));
vi.mock("@/components/birthday/SoundManager", () => ({ useSoundManager: () => sounds }));
vi.mock("@/components/birthday/Confetti", () => ({ useConfetti: () => ({ fireStars: vi.fn(), fireConfetti: vi.fn() }) }));

beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); });
afterEach(() => { vi.useRealTimers(); Reflect.deleteProperty(navigator, "vibrate"); });

describe("HighlightedText", () => {
    it("shows the whole text at once without the typewriter", () => {
        const { container } = render(<HighlightedText text="Hello *dear* you" />);
        expect(container).toHaveTextContent("Hello dear you");
        expect(container.querySelector(".font-script")).toHaveTextContent("dear");
    });

    it("types one letter at a time and reports the end once", () => {
        const onType = vi.fn();
        const onComplete = vi.fn();
        const { container } = render(<HighlightedText text="Hi *you*" typewriter speed={10} delay={50} onType={onType} onComplete={onComplete} />);
        const visible = () => container.querySelector("[aria-hidden]")!.textContent;
        advance(50, 10);
        expect(visible()).toBe("");
        advance(20, 10);
        expect(visible()).toBe("Hi");
        advance(100, 10);
        expect(visible()).toBe("Hi you");
        expect(onType).toHaveBeenCalledTimes(6);
        expect(onComplete).toHaveBeenCalledTimes(1);
        expect(container.querySelector(".animate-blink")).toBeNull();
    });

    it("styles highlights for each relationship", () => {
        const classes = RELATIONSHIPS.map((relationship) => {
            const { container, unmount } = render(<HighlightedText text="*dear*" relationship={relationship} />);
            const name = container.querySelector("span span")!.className;
            unmount();
            return name;
        });
        expect(new Set(classes).size).toBe(3);
    });
});

describe("SpecialMessage", () => {
    it.each(LANGUAGES)("greets every relationship and gender in its own words in %s", (language) => {
        const greetings = (["partner", "friend"] as const).flatMap((relationship) => GENDERS.map((gender) => {
            setConfig({ language, relationship, gender, customMessage: "" });
            const { container, unmount } = render(<SpecialMessage />);
            const text = container.querySelector("h2")!.textContent!;
            expect(container.textContent).toMatch(SCRIPT[language]);
            unmount();
            return text;
        }));
        expect(new Set(greetings).size).toBe(6);
    });

    it.each(LANGUAGES)("greets family with and without a name in %s", (language) => {
        setConfig({ language, relationship: "family", name: "", customMessage: "See you soon" });
        const { container } = render(<SpecialMessage />);
        expect(container).toHaveTextContent("Seeyousoon");
        const unnamed = container.querySelector("h2")!.textContent;
        setConfig({ language, relationship: "family", name: "Aria" });
        expect(container.querySelector("h2")!.textContent).not.toBe(unnamed);
    });

    it("animates to the configured pace", () => {
        const stiffness = (["fast", "moderate", "slow"] as const).map((animationSpeed) => {
            setConfig({ animationSpeed });
            return renderHook(() => useStoryVariants()).result.current.item.visible.transition.stiffness;
        });
        expect(stiffness).toEqual([400, 100, 50]);
    });
});

describe("PasswordUnlock", () => {
    const FORMATS = ["MMDD", "DDMM", "YYYYMMDD", "YYYY-MM-DD", "MM-DD", "DD-MM", "YYYY", "OTHER", undefined];
    const hint = () => {
        const { container, unmount } = render(<PasswordUnlock onUnlock={vi.fn()} />);
        fireEvent.click(container.querySelector("button[type=button]")!);
        const text = container.querySelector("p.italic")!.textContent!;
        const inputMode = screen.getByRole("textbox").getAttribute("inputmode");
        unmount();
        return { text, inputMode };
    };

    it.each(LANGUAGES)("explains every date format in %s", (language) => {
        for (const passwordFormat of FORMATS) {
            setConfig({ language, password: "", passwordHint: "", passwordFormat } as never);
            const { text, inputMode } = hint();
            expect(text).toMatch(SCRIPT[language]);
            if (passwordFormat && passwordFormat !== "OTHER") expect(text).toContain(passwordFormat);
            expect(inputMode).toBe(/-|OTHER/.test(passwordFormat ?? "") ? "text" : "numeric");
        }
        setConfig({ language, password: "tulip", passwordHint: "" });
        expect(hint().text).toMatch(SCRIPT[language]);
        expect(hint().text).not.toContain("tulip");
    });

    it("prefers the hint from the settings", () => {
        setConfig({ language: "en", password: "1234", passwordHint: "Our first trip" });
        expect(hint()).toEqual({ text: "Our first trip", inputMode: "numeric" });
    });

    it("buzzes, offers a hint after two mistakes, and unlocks once", () => {
        navigator.vibrate = vi.fn();
        const onUnlock = vi.fn();
        setConfig({ language: "en", password: "secret", passwordHint: "Our first trip", favoriteColor: "" });
        const { container } = render(<PasswordUnlock onUnlock={onUnlock} />);
        const form = container.querySelector("form")!;
        const type = (value: string) => { fireEvent.change(screen.getByRole("textbox"), { target: { value } }); fireEvent.submit(form); };
        type("wrong");
        expect(screen.getByRole("alert")).toBeInTheDocument();
        expect(navigator.vibrate).toHaveBeenCalledTimes(1);
        expect(screen.queryByText("Our first trip")).toBeNull();
        type("wrong again");
        expect(screen.getByText("Our first trip")).toBeInTheDocument();
        type("secret");
        fireEvent.submit(form);
        advance(1_300);
        expect(onUnlock).toHaveBeenCalledTimes(1);
        expect(sounds.playReveal).toHaveBeenCalledTimes(1);
    });
});

describe("SoundToggle", () => {
    it.each(LANGUAGES)("names both states in %s", (language) => {
        setConfig({ language });
        render(<SoundToggle />);
        const button = screen.getByRole("button");
        const on = button.getAttribute("aria-label")!;
        act(() => button.click());
        const off = button.getAttribute("aria-label")!;
        expect(on).toMatch(SCRIPT[language]);
        expect(off).toMatch(SCRIPT[language]);
        expect(off).not.toBe(on);
        expect(sounds.setMuted).toHaveBeenLastCalledWith(true);
    });
});
