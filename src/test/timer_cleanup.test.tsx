import { StrictMode, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { BalloonPopGame } from "@/components/birthday/BalloonPopGame";
import { BirthdayQuiz } from "@/components/birthday/BirthdayQuiz";
import { useConfetti } from "@/components/birthday/Confetti";
import { HeartTree } from "@/components/birthday/HeartTree";
import { KineticText } from "@/components/birthday/KineticText";
import { MainBirthday } from "@/components/birthday/MainBirthday";
import { PasswordUnlock } from "@/components/birthday/PasswordUnlock";
import { ShareCelebrationModal } from "@/components/birthday/ShareCelebrationModal";
import { SplashScreen } from "@/components/birthday/SplashScreen";
import { TypeWriter } from "@/components/birthday/TypeWriter";
import { translations } from "@/i18n";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";

const sounds = vi.hoisted(() => ({
    playPop: vi.fn(),
    playReveal: vi.fn(),
    playBoom: vi.fn(),
    playWhoosh: vi.fn(),
    playType: vi.fn(),
    startMusic: vi.fn(),
    setBgVolume: vi.fn(),
}));
vi.mock("@/components/birthday/SoundManager", () => ({ useSoundManager: () => sounds }));
vi.mock("canvas-confetti", () => ({
    default: Object.assign(vi.fn(), { create: () => Object.assign(vi.fn(), { reset: vi.fn() }) }),
}));
// jsdom has no WebGL, and these tests do not need the cake
vi.mock("@/components/birthday/CakeCutting", () => ({ CakeCutting: () => null }));

const initialConfig = useBirthdayStore.getState().config;
const setConfig = (config: Partial<typeof initialConfig>) =>
    act(() => useBirthdayStore.setState((state) => ({ config: { ...state.config, ...config } })));
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
// Exit animations run on real frames, so they need real time to finish
const realTimeout = globalThis.setTimeout;
const finishAnimations = () => act(() => new Promise<void>((resolve) => { realTimeout(resolve, 500); }));

const stubClipboard = () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    return writeText;
};

const resetScene = () => {
    vi.clearAllMocks();
    window.IntersectionObserver = vi.fn().mockImplementation(() => ({ observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }));
    useBirthdayStore.setState({
        config: { ...initialConfig, name: "Aria", language: "en", relationship: "partner", interests: [] },
    });
};

// These come first: framer-motion keeps waiting for a frame that was scheduled on fake timers
describe("Scenes with exit animations", () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        resetScene();
        return () => {
            vi.useRealTimers();
            Reflect.deleteProperty(navigator, "clipboard");
        };
    });

    it("shows the balloon words in the new language and keeps popped balloons popped", async () => {
        render(<BalloonPopGame />);
        fireEvent.click(screen.getAllByRole("button", { name: /balloon/i })[0]);
        await finishAnimations();
        expect(screen.getByText("You")).toBeInTheDocument();
        setConfig({ language: "fr" });
        expect(screen.queryByText("You")).toBeNull();
        expect(screen.getByText("Tu")).toBeInTheDocument();
    });

    it("shows a leaf message for its full time after another leaf was clicked", async () => {
        const { container } = render(<HeartTree />);
        advance(4600);
        const leaves = screen.getAllByRole("button", { name: /^Open wish leaf/ });
        const quote = () => container.textContent?.match(/"[^"]+"/)?.[0];
        fireEvent.click(leaves[0]);
        advance(4000);
        fireEvent.click(leaves[1]);
        const second = quote();
        expect(second).toBeTruthy();
        advance(2000);
        await finishAnimations();
        expect(quote()).toBe(second);
    });

    it.each([
        ["fewer", { relationship: "partner" }, { relationship: "friend" }, 3],
        ["other", { relationship: "friend", interests: ["car"] }, { interests: ["coding"] }, 4],
    ] as const)("starts the quiz again when it has %s questions", async (_name, before, after, count) => {
        setConfig(before as Partial<typeof initialConfig>);
        render(<BirthdayQuiz />);
        const answer = () => fireEvent.click(screen.getByRole("button", { name: /Option 3/ }));
        answer();
        advance(3000);
        await finishAnimations();
        expect(screen.getByText(/Question 2 of 4/)).toBeInTheDocument();
        expect(screen.getByText("Score: 1")).toBeInTheDocument();
        answer();
        setConfig(after as Partial<typeof initialConfig>);
        advance(3000);
        expect(screen.getByText(new RegExp(`Question 1 of ${count}`))).toBeInTheDocument();
        expect(screen.getByText("Score: 0")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /Option 1/ })).toBeEnabled();
    });

    it("keeps the quiz going when only the language changes", async () => {
        render(<BirthdayQuiz />);
        fireEvent.click(screen.getByRole("button", { name: /Option 3/ }));
        advance(3000);
        await finishAnimations();
        setConfig({ language: "fr" });
        expect(screen.getByText("Question 2 / 4")).toBeInTheDocument();
        expect(screen.getByText("Score : 1")).toBeInTheDocument();
    });

    it("starts the share form from the current config each time it opens", async () => {
        const { rerender } = render(<ShareCelebrationModal isOpen onClose={() => {}} />);
        rerender(<ShareCelebrationModal isOpen={false} onClose={() => {}} />);
        await finishAnimations();
        expect(screen.queryByRole("dialog")).toBeNull();
        setConfig({ name: "Mina" });
        rerender(<ShareCelebrationModal isOpen onClose={() => {}} />);
        fireEvent.click(screen.getByRole("tab", { name: /Customize Surprise/i }));
        expect(screen.getByDisplayValue("Mina")).toBeInTheDocument();
    });

    it("resets the copied label when the share dialog reopens before it has faded out", async () => {
        stubClipboard();
        const { rerender } = render(<ShareCelebrationModal isOpen onClose={() => {}} />);
        await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Copy share link" })); });
        expect(screen.getByText("Copied!")).toBeInTheDocument();
        rerender(<ShareCelebrationModal isOpen={false} onClose={() => {}} />);
        rerender(<ShareCelebrationModal isOpen onClose={() => {}} />);
        advance(3000);
        expect(screen.getByText("Copy")).toBeInTheDocument();
    });

    it("resets the share form when the dialog reopens before it has faded out", () => {
        const { rerender } = render(<ShareCelebrationModal isOpen onClose={() => {}} />);
        fireEvent.click(screen.getByRole("tab", { name: /Customize Surprise/i }));
        fireEvent.change(screen.getByDisplayValue("Aria"), { target: { value: "Someone else" } });
        rerender(<ShareCelebrationModal isOpen={false} onClose={() => {}} />);
        setConfig({ name: "Mina" });
        rerender(<ShareCelebrationModal isOpen onClose={() => {}} />);
        fireEvent.click(screen.getByRole("tab", { name: /Customize Surprise/i }));
        expect(screen.getByDisplayValue("Mina")).toBeInTheDocument();
        expect(screen.queryByDisplayValue("Someone else")).toBeNull();
    });

    it("does not copy the link once the share dialog is closing", async () => {
        const writeText = stubClipboard();
        const { rerender } = render(<ShareCelebrationModal isOpen onClose={() => {}} />);
        const copy = screen.getByRole("button", { name: "Copy share link" });
        rerender(<ShareCelebrationModal isOpen={false} onClose={() => {}} />);
        await act(async () => { fireEvent.click(copy); });
        expect(writeText).not.toHaveBeenCalled();
    });
});

describe("Timer cleanup", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        resetScene();
        return () => vi.useRealTimers();
    });

    it("keeps the gift closed when it is closed during the party stage", () => {
        render(<MainBirthday />);
        fireEvent.click(screen.getByText(translations.en.gift.title));
        const party = screen.getByText(translations.en.gift.partyTitle);
        fireEvent.click(party.closest(".fixed")!);
        advance(5000);
        expect(screen.queryByText(translations.en.gift.revealTitle)).toBeNull();
    });

    it("plays no opening sounds after the main scene unmounts", () => {
        const { unmount } = render(<MainBirthday />);
        unmount();
        advance(3000);
        expect(sounds.playBoom).not.toHaveBeenCalled();
        expect(sounds.playReveal).not.toHaveBeenCalled();
        expect(vi.getTimerCount()).toBe(0);
    });

    it("plays each balloon pop once in StrictMode", () => {
        render(<StrictMode><BalloonPopGame /></StrictMode>);
        const balloons = screen.getAllByRole("button", { name: /balloon/i });
        fireEvent.click(balloons[0]);
        fireEvent.click(balloons[0]);
        expect(sounds.playPop).toHaveBeenCalledTimes(1);
        expect(confetti).toHaveBeenCalledTimes(1);
        balloons.slice(1).forEach((balloon) => fireEvent.click(balloon));
        advance(1000);
        expect(sounds.playReveal).toHaveBeenCalledTimes(1);
    });

    it.each(["fireCannon", "fireCinematicCelebration"] as const)("stops %s when the component unmounts", (name) => {
        const Harness = () => {
            const api = useConfetti();
            return <button onClick={api[name]}>fire</button>;
        };
        const { unmount } = render(<Harness />);
        fireEvent.click(screen.getByRole("button"));
        advance(200);
        const fired = vi.mocked(confetti).mock.calls.length;
        expect(fired).toBeGreaterThan(0);
        unmount();
        advance(4000);
        expect(confetti).toHaveBeenCalledTimes(fired);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("forgets a celebration that ended because its dialog closed", () => {
        const Harness = () => {
            const [open, setOpen] = useState(true);
            const { dialogCanvas, fireCinematicCelebration } = useConfetti();
            return (<>
                <button onClick={fireCinematicCelebration}>fire</button>
                <button onClick={() => setOpen(false)}>close</button>
                {open && dialogCanvas}
            </>);
        };
        const { unmount } = render(<Harness />);
        fireEvent.click(screen.getByText("fire"));
        advance(200);
        fireEvent.click(screen.getByText("close"));
        advance(200);
        expect(vi.getTimerCount()).toBe(0);
        // Unmounting cancels only what is still registered.
        const cancelFrame = vi.spyOn(window, "cancelAnimationFrame");
        unmount();
        expect(cancelFrame).not.toHaveBeenCalled();
        cancelFrame.mockRestore();
    });

    it.each([
        ["after a tap", ["splash", "skip"]],
        ["before a tap", ["skip", "splash"]],
    ])("does not start the next phase when the splash screen is skipped %s", (_name, clicks) => {
        const onStart = vi.fn();
        const App = () => {
            const [shown, setShown] = useState(true);
            return (<>
                <button onClick={() => setShown(false)}>skip</button>
                <AnimatePresence>
                    {shown && <motion.div key="splash" exit={{ opacity: 0 }} transition={{ duration: 5 }}><SplashScreen onStart={onStart} /></motion.div>}
                </AnimatePresence>
            </>);
        };
        render(<App />);
        clicks.forEach((click) => fireEvent.click(screen.getByText(click === "skip" ? "skip" : translations.en.splash.tapAnywhereToBegin)));
        advance(1000);
        expect(onStart).not.toHaveBeenCalled();
    });

    it("does not unlock after the password screen unmounts", () => {
        setConfig({ password: "rose" });
        const onUnlock = vi.fn();
        const { container, unmount } = render(<PasswordUnlock onUnlock={onUnlock} />);
        fireEvent.change(container.querySelector("input")!, { target: { value: "rose" } });
        fireEvent.submit(container.querySelector("form")!);
        expect(sounds.playReveal).toHaveBeenCalled();
        unmount();
        advance(2000);
        expect(onUnlock).not.toHaveBeenCalled();
    });

    it.each([
        ["TypeWriter", (onComplete: () => void) => <TypeWriter text="Hi" speed={100} onComplete={onComplete} />, 60],
        ["KineticText", (onComplete: () => void) => <KineticText text="Hi" animation="wave" onComplete={onComplete} />, 500],
    ] as const)("%s completes once when its parent keeps passing new callbacks", (_name, element, step) => {
        const onComplete = vi.fn();
        const { rerender } = render(element(() => onComplete()));
        for (let i = 0; i < 12; i++) {
            advance(step);
            rerender(element(() => onComplete()));
        }
        expect(onComplete).toHaveBeenCalledTimes(1);
    });
});
