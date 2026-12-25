import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SplashScreen } from "@/components/birthday/SplashScreen";
import { translations } from "@/i18n";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";

const sounds = vi.hoisted(() => ({ startMusic: vi.fn(), playPop: vi.fn() }));
vi.mock("@/components/birthday/SoundManager", () => ({ useSoundManager: () => sounds }));

const setLanguage = (language: string) =>
    useBirthdayStore.setState((state) => ({ config: { ...state.config, language } }));

describe("SplashScreen", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        setLanguage("en");
        return () => vi.useRealTimers();
    });

    it("has one native button and keeps the headings out of it", () => {
        render(<SplashScreen onStart={vi.fn()} />);
        const button = screen.getByRole("button", { name: translations.en.splash.tapAnywhereToBegin });
        expect(button.tagName).toBe("BUTTON");
        for (const heading of screen.getAllByRole("heading")) {
            expect(heading.closest("button, [role='button']")).toBeNull();
        }
    });

    it("starts once when the button is activated", () => {
        const onStart = vi.fn();
        render(<SplashScreen onStart={onStart} />);
        fireEvent.click(screen.getByRole("button"));
        fireEvent.click(screen.getByRole("button"));
        vi.advanceTimersByTime(700);
        expect(onStart).toHaveBeenCalledTimes(1);
        expect(sounds.startMusic).toHaveBeenCalledTimes(1);
    });

    it("starts with a tap outside the button", () => {
        const onStart = vi.fn();
        render(<SplashScreen onStart={onStart} />);
        fireEvent.click(screen.getByRole("heading", { level: 2 }));
        vi.advanceTimersByTime(700);
        expect(onStart).toHaveBeenCalledTimes(1);
    });

    it.each(["en", "fr", "bn", "hi"] as const)("shows the subtitle in %s", (language) => {
        setLanguage(language);
        render(<SplashScreen onStart={vi.fn()} />);
        expect(screen.getByText(translations[language].splash.madeWithLove)).toBeTruthy();
    });

    it("translates the subtitle in every language", () => {
        const subtitles = Object.values(translations).map((t) => t.splash.madeWithLove);
        expect(new Set(subtitles).size).toBe(subtitles.length);
    });
});
