import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BalloonPopGame } from "@/components/birthday/BalloonPopGame";
import { Balloons } from "@/components/birthday/Balloons";
import { HeartTree } from "@/components/birthday/HeartTree";
import { KineticText } from "@/components/birthday/KineticText";
import { MainBirthday } from "@/components/birthday/MainBirthday";
import { advance, GENDERS, LANGUAGES, RELATIONSHIPS, SCRIPT, setConfig, stubObserver } from "./helpers";

const confetti = vi.hoisted(() => ({ fireConfetti: vi.fn(), fireCannon: vi.fn(), fireStars: vi.fn(), dialogCanvas: null }));
vi.mock("@/components/birthday/Confetti", () => ({ useConfetti: () => confetti }));
vi.mock("@/components/birthday/CakeCutting", () => ({ CakeCutting: () => <p>cake</p> }));
vi.mock("@/components/birthday/ShareCelebrationModal", () => ({
    ShareCelebrationModal: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => isOpen ? <button onClick={onClose}>close share</button> : null,
}));
vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

let showOnScreen: (visible: boolean) => void;
beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); showOnScreen = stubObserver(); navigator.vibrate = vi.fn(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); Reflect.deleteProperty(navigator, "vibrate"); window.innerWidth = 1024; });

const ALL_RELATIONSHIPS = ["partner", "friend", "brother", "sibling", "sister", "father", "mother", "grandfather", "grandmother", "mentor", "colleague", "family"] as const;

describe("BalloonPopGame", () => {
    const words = (container: HTMLElement) => {
        container.querySelectorAll('[role="button"]').forEach((balloon) => fireEvent.click(balloon));
        return container.textContent!;
    };

    it.each(LANGUAGES)("has a secret message for every relationship in %s", (language) => {
        const messages = ALL_RELATIONSHIPS.map((relationship) => {
            setConfig({ language, relationship });
            const { container, unmount } = render(<BalloonPopGame />);
            const text = words(container);
            unmount();
            expect(text).toMatch(SCRIPT[language]);
            return text;
        });
        expect(new Set(messages).size).toBeGreaterThanOrEqual(8);
    });

    it("celebrates once when every balloon is popped and can start again", () => {
        window.innerWidth = 400;
        setConfig({ language: "en", relationship: undefined, favoriteColor: "" } as never);
        const { container } = render(<BalloonPopGame />);
        const first = screen.getByRole("button", { name: "Pop balloon 1" });
        fireEvent.click(first);
        fireEvent.click(first);
        expect(confetti.fireConfetti).toHaveBeenCalledTimes(1);
        words(container);
        advance(500);
        expect(confetti.fireConfetti).toHaveBeenCalledTimes(5);
        expect(confetti.fireConfetti).toHaveBeenLastCalledWith({ particleCount: 150, spread: 140 });
        fireEvent.click(container.querySelector("button")!);
        expect(screen.queryByText("loved! 💖")).toBeNull();
    });
});

describe("Balloons", () => {
    it("shows fewer balloons on phones and with reduced motion", () => {
        const count = () => {
            const { container, unmount } = render(<Balloons />);
            const amount = container.firstElementChild!.children.length;
            unmount();
            return amount;
        };
        setConfig({ relationship: "partner", reducedMotion: false });
        expect(count()).toBe(20);
        window.innerWidth = 400;
        setConfig({ relationship: "friend", reducedMotion: false });
        expect(count()).toBe(8);
        setConfig({ relationship: "family", reducedMotion: true });
        expect(count()).toBe(4);
    });
});

describe("HeartTree", () => {
    const grow = () => advance(12_000, 100);

    it.each(LANGUAGES)("opens a wish for every relationship in %s", (language) => {
        for (const relationship of ALL_RELATIONSHIPS) for (const gender of GENDERS) {
            setConfig({ language, relationship, gender, photos: [], favoriteColor: "" });
            const { container, unmount } = render(<HeartTree />);
            advance(4_600);
            const before = container.textContent;
            fireEvent.click(screen.getByRole("button", { name: "Open wish leaf 1" }));
            expect(container.textContent).not.toBe(before);
            expect(container.textContent).toMatch(SCRIPT[language]);
            unmount();
        }
    });

    it("opens a leaf with the keyboard and hangs photos on the tree", () => {
        setConfig({ language: "en", relationship: "partner", photos: ["https://photos.test/a.jpg"] });
        const { container } = render(<HeartTree />);
        grow();
        expect(container.querySelectorAll("image")).toHaveLength(1);
        const leaf = screen.getByRole("button", { name: "Open wish leaf 2" });
        const before = container.textContent;
        fireEvent.keyDown(leaf, { key: "a" });
        expect(container.textContent).toBe(before);
        fireEvent.keyDown(leaf, { key: "Enter" });
        expect(container.textContent).not.toBe(before);
        fireEvent.keyDown(screen.getByRole("button", { name: "Open wish leaf 3" }), { key: " " });
        expect(container.textContent).not.toBe(before);
    });

    it("starts to grow when it comes near the screen", () => {
        vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 Chrome/140");
        setConfig({ language: "en", relationship: "partner", photos: undefined } as never);
        const { container } = render(<HeartTree />);
        const scale = () => screen.getByRole("button", { name: "Open wish leaf 1" }).getAttribute("transform");
        grow();
        expect(scale()).toContain("scale(0)");
        showOnScreen(false);
        grow();
        expect(scale()).toContain("scale(0)");
        showOnScreen(true);
        grow();
        expect(scale()).not.toContain("scale(0)");
        expect(container.querySelector("image")).toBeNull();
    });
});

describe("KineticText", () => {
    it("keeps unknown animations still", () => {
        const { container } = render(<KineticText text="Hi" animation={"unknown" as never} delay={0} />);
        advance(100);
        const letter = container.querySelector<HTMLElement>("[aria-hidden] span")!;
        expect(letter.style.display).toBe("inline-block");
        expect(letter.style.animation).toBe("");
    });
});

describe("MainBirthday", () => {
    const sections = { showPhotoSection: true, showCakeSection: true, showQuizSection: true, showGiftSection: true, showHeartTreeSection: true, showVideoSection: true, showFinalSurprise: true };

    it.each(LANGUAGES)("shows every section in %s", (language) => {
        setConfig({ ...sections, language, name: "Aria", age: 25, relationship: "friend", interests: ["Car", "music"], senderName: "", favoriteEmojis: ["heart"] });
        const { container } = render(<MainBirthday />);
        advance(2_200);
        expect(container.firstElementChild).toHaveClass("opacity-100");
        expect(confetti.fireCannon).toHaveBeenCalledTimes(1);
        expect(screen.getByText("cake")).toBeInTheDocument();
        expect(container).toHaveTextContent("✦ Car");
        expect(container).toHaveTextContent(`LEGEND-RIDE-${String(new Date().getFullYear()).slice(-2)}`);
        expect(container.querySelector("footer")!.textContent).toMatch(SCRIPT[language]);
        const labels = ["🎊", "🎈", "💫", "💌"].map((icon) => Array.from(container.querySelectorAll("button")).find((button) => button.textContent!.startsWith(icon))!);
        labels.forEach((button) => expect(button.textContent).toMatch(SCRIPT[language]));
        labels.forEach((button) => fireEvent.click(button));
        advance(1_000);
        expect(confetti.fireCannon).toHaveBeenCalledTimes(2);
        fireEvent.click(screen.getByText("close share"));
        expect(screen.queryByText("close share")).toBeNull();
        fireEvent.click(container.querySelector("footer button")!);
        expect(screen.getByText("close share")).toBeInTheDocument();
    });

    it("hides sections that are turned off", () => {
        window.innerWidth = 400;
        setConfig({ language: "en", ...Object.fromEntries(Object.keys(sections).map((key) => [key, false])), interests: undefined, age: 0, relationship: "partner", favoriteColor: "", favoriteEmojis: [], senderName: "Sam" } as never);
        const { container } = render(<MainBirthday />);
        expect(screen.queryByText("cake")).toBeNull();
        expect(container.querySelector("#cake-section")).toBeNull();
        expect(container.querySelector("footer")).toHaveTextContent("Sam");
    });

    it.each([["partner", ["reading"], "LOVE-SPARK", 1024], ["family", [" Space travel"], "HOME-TRIP", 400]] as const)("opens the gift for %s with its own code", (relationship, interests, code, width) => {
        window.innerWidth = width;
        setConfig({ ...sections, language: "en", relationship, interests: [...interests] });
        const { container } = render(<MainBirthday />);
        const gift = Array.from(container.querySelectorAll("button")).find((button) => button.textContent!.includes("🎁"))!;
        expect(gift).toHaveTextContent(code);
        fireEvent.click(gift);
        fireEvent.click(gift);
        expect(document.querySelector("dialog")).not.toHaveTextContent(code);
        advance(2_100);
        expect(document.querySelector("dialog")).toHaveTextContent(code);
        fireEvent.click(document.querySelector("dialog button")!);
        expect(document.querySelector("dialog")).toBeNull();
        fireEvent.click(gift);
        fireEvent(document.querySelector("dialog")!, new Event("cancel", { cancelable: true }));
        expect(document.querySelector("dialog")).toBeNull();
    });

    it.each([1024, 400])("counts down cake taps to a mega surprise at %ipx", (width) => {
        window.innerWidth = width;
        setConfig({ language: "en", relationship: "family", interests: [] });
        render(<MainBirthday />);
        const cake = screen.getByText("🎂", { selector: "button" });
        for (let i = 0; i < 6; i++) fireEvent.click(cake);
        expect(screen.queryByText(/MEGA SURPRISE/)).toBeNull();
        fireEvent.click(cake);
        expect(screen.getByText(/MEGA SURPRISE/)).toBeInTheDocument();
        expect(navigator.vibrate).toHaveBeenCalled();
        advance(10_000);
        expect(screen.queryByText(/MEGA SURPRISE/)).toBeNull();
    });

    it.each(RELATIONSHIPS)("greets %s without a name", (relationship) => {
        setConfig({ language: "en", relationship, name: "", interests: [] });
        const { container } = render(<MainBirthday />);
        expect(container.querySelector("h1")).toHaveTextContent(/happy birthday/i);
    });
});
