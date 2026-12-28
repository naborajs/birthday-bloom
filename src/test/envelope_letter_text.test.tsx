import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EnvelopeLetterScene } from "@/components/birthday/EnvelopeLetterScene";
import { advance, LANGUAGES, RELATIONSHIPS, SCRIPT, setConfig } from "./helpers";

const tailored = vi.hoisted(() => ({ letter: "" as string | null }));
vi.mock("@/features/core/store/SuperPersonalizedLogic", async (original) => {
    const actual = await original<typeof import("@/features/core/store/SuperPersonalizedLogic")>();
    return { ...actual, getHighlySpecificLetter: (...args: Parameters<typeof actual.getHighlySpecificLetter>) => tailored.letter ?? actual.getHighlySpecificLetter(...args) };
});
vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

beforeEach(() => { vi.useFakeTimers(); tailored.letter = null; navigator.vibrate = vi.fn(); });
afterEach(() => { vi.useRealTimers(); Reflect.deleteProperty(navigator, "vibrate"); window.innerWidth = 1024; });

const open = () => {
    const view = render(<EnvelopeLetterScene onComplete={vi.fn()} />);
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button"));
    advance(1_000);
    return view.container.querySelector(".sr-only")!.textContent!;
};

describe("EnvelopeLetterScene text", () => {
    it.each(LANGUAGES.flatMap((language) => RELATIONSHIPS.map((relationship) => ({ language, relationship }))))(
        "has a letter for $relationship in $language when there is no tailored one", ({ language, relationship }) => {
            tailored.letter = "";
            setConfig({ language, relationship, customMessage: "", letterOverride: "" });
            const letter = open();
            expect(letter).toMatch(SCRIPT[language]);
            expect(letter.split("\n\n").length).toBeGreaterThanOrEqual(3);
        });

    it.each(LANGUAGES)("writes a tailored letter without a name in %s", (language) => {
        setConfig({ language, name: "", gender: undefined, interests: undefined, relationship: undefined, senderName: "" } as never);
        expect(open()).toMatch(SCRIPT[language]);
    });

    it("prefers the letter from the settings", () => {
        setConfig({ language: "en", letterOverride: "First part\n\n Second part \n\n", senderName: "Sam", letterTitle: "For Aria" });
        expect(open()).toBe("First part\n\nSecond part");
        expect(screen.getByText("— Sam")).toBeInTheDocument();
        expect(screen.getByRole("heading", { name: "For Aria" })).toBeInTheDocument();
    });

    it("puts the personal message after the greeting, but only once", () => {
        const customMessage = "Remember our trip to the lake?";
        setConfig({ language: "en", customMessage, letterOverride: "" });
        expect(open().split("\n\n")[1]).toBe(customMessage);
    });

    it("does not repeat a personal message that the letter already has", () => {
        tailored.letter = "Hello dear friend.\n\nRemember our trip to the lake?";
        setConfig({ language: "en", customMessage: "Remember our trip to the lake?", letterOverride: "" });
        expect(open()).toBe(tailored.letter);
    });

    it("uses the personal message alone when there is no tailored letter", () => {
        tailored.letter = "";
        setConfig({ language: "en", customMessage: "One long message\n\nand its end", letterOverride: "" });
        expect(open()).toBe("One long message\n\nand its end");
    });

    it("types the letter to the end", () => {
        window.innerWidth = 400;
        setConfig({ language: "en", letterOverride: "Short one" });
        open();
        advance(400, 20);
        expect(screen.queryByRole("button", { name: "Reveal All" })).toBeNull();
        expect(screen.getByRole("button", { name: /continue celebration/i })).toBeInTheDocument();
    });
});
