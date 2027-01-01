import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CakeCutting } from "@/components/birthday/CakeCutting";
import { advance, GENDERS, LANGUAGES, RELATIONSHIPS, SCRIPT, setConfig, stubObserver } from "./helpers";

const celebrate = vi.hoisted(() => vi.fn());
vi.mock("@/components/birthday/Confetti", () => ({
    useConfetti: () => ({ dialogCanvas: null, fireCinematicCelebration: celebrate }),
}));
vi.mock("@/components/birthday/Cake3D", () => ({ Cake3D: ({ phase }: { phase: string }) => <div>phase {phase}</div> }));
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
    window.innerWidth = 1024;
});

const dialogButtons = () => Array.from(document.querySelectorAll<HTMLButtonElement>("dialog button"));
const openCake = () => {
    fireEvent.click(document.querySelectorAll("button")[0]);
    advance(1_200);
};

describe("CakeCutting", () => {
    it.each(LANGUAGES.flatMap((language) => RELATIONSHIPS.map((relationship) => ({ language, relationship }))))(
        "goes from the cake to the last wish for $relationship in $language", ({ language, relationship }) => {
            setConfig({ language, relationship, name: "Aria", age: 25 });
            render(<CakeCutting />);
            openCake();
            expect(document.querySelector("dialog")).toHaveTextContent("Aria");
            expect(document.querySelector("dialog")).toHaveTextContent("25 ✨");
            fireEvent.click(dialogButtons()[1]);
            advance(1_200 + 2_200 + 2_400 + 200);
            fireEvent.click(dialogButtons()[1]);
            expect(celebrate).not.toHaveBeenCalled();
            advance(1_200);
            expect(celebrate).toHaveBeenCalledTimes(1);
            advance(1_400 + 5 * 4_200);
            expect(document.querySelector("dialog")?.textContent).toMatch(SCRIPT[language]);
            const finish = dialogButtons().at(-1)!;
            expect(finish).toHaveTextContent("✕");
            fireEvent.click(finish);
            expect(document.querySelector("dialog")).toBeNull();
        });

    it("closes with its button", () => {
        setConfig({ language: "en", relationship: "friend", name: "Aria" });
        render(<CakeCutting />);
        openCake();
        fireEvent.click(dialogButtons()[0]);
        expect(document.querySelector("dialog")).toBeNull();
    });

    it("closes with Escape", () => {
        setConfig({ language: "en", relationship: "friend", name: "Aria" });
        render(<CakeCutting />);
        openCake();
        fireEvent(document.querySelector("dialog")!, new Event("cancel", { cancelable: true }));
        expect(document.querySelector("dialog")).toBeNull();
    });

    it("cuts the cake by itself when nobody taps", () => {
        window.innerWidth = 400;
        setConfig({ language: "en", relationship: "friend", name: "", age: 0, favoriteColor: "" });
        render(<CakeCutting />);
        openCake();
        fireEvent.click(screen.getByRole("button", { name: /blow now/i }));
        advance(6_000);
        expect(screen.getByRole("button", { name: /cut the cake/i })).toBeInTheDocument();
        advance(5_500 + 1_200);
        expect(celebrate).toHaveBeenCalledTimes(1);
        advance(3_500);
        expect(document.querySelector("dialog")).toHaveTextContent("Yo Legend!");
    });

    it.each(LANGUAGES)("starts the wishes differently for each gender in %s", (language) => {
        for (const relationship of ["partner", "family"] as const) {
            const texts = GENDERS.map((gender) => {
                setConfig({ language, relationship, gender, name: "" });
                const { unmount } = render(<CakeCutting />);
                openCake();
                fireEvent.click(dialogButtons()[1]);
                advance(6_000 + 5_500 + 1_200 + 3_500);
                const text = document.querySelector("dialog")?.textContent;
                unmount();
                return text;
            });
            expect(new Set(texts).size).toBe(3);
        }
    });

    it.each([
        { language: "fr", relationship: "partner", female: "Ma Princesse", male: "Mon Prince" },
        { language: "hi", relationship: "partner", female: "मेरी रानी", male: "मेरे राजा" },
        { language: "hi", relationship: "family", female: "हमारी सबसे प्यारी रानी", male: "हमारे सबसे प्यारे राजा" },
    ] as const)("makes the first wish agree with the gender for $relationship in $language", ({ language, relationship, female, male }) => {
        for (const [gender, expected] of [["female", female], ["male", male]] as const) {
            setConfig({ language, relationship, gender, name: "" });
            const { unmount } = render(<CakeCutting />);
            openCake();
            fireEvent.click(dialogButtons()[1]);
            advance(6_000 + 5_500 + 1_200 + 3_500);
            expect(document.querySelector("dialog")).toHaveTextContent(expected);
            unmount();
        }
    });
});
