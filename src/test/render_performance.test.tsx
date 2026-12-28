import { Profiler } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import { EmojiCursorTrail } from "@/components/birthday/EmojiCursorTrail";
import { FakeChatScene } from "@/components/birthday/FakeChatScene";
import { MainBirthday } from "@/components/birthday/MainBirthday";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";

const sounds = vi.hoisted(() => ({
    playPop: vi.fn(),
    playReveal: vi.fn(),
    playBoom: vi.fn(),
    playWhoosh: vi.fn(),
    playType: vi.fn(),
    setBgVolume: vi.fn(),
}));
// The chat scene calls this hook once per render, so the calls count its renders
const useSoundManager = vi.hoisted(() => vi.fn());
vi.mock("@/components/birthday/SoundManager", () => ({ useSoundManager }));
vi.mock("canvas-confetti", () => ({
    default: Object.assign(vi.fn(), { create: () => Object.assign(vi.fn(), { reset: vi.fn() }) }),
}));
// jsdom has no WebGL, and these tests do not need the cake
vi.mock("@/components/birthday/CakeCutting", () => ({ CakeCutting: () => null }));

const initialConfig = useBirthdayStore.getState().config;
const inputText = () => screen.getByLabelText("Record voice note").closest(".overflow-y-auto")!.textContent;
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("Render performance", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        MotionGlobalConfig.skipAnimations = true;
        useSoundManager.mockReset().mockReturnValue(sounds);
        window.IntersectionObserver = vi.fn().mockImplementation(() => ({ observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }));
        useBirthdayStore.setState({
            config: { ...initialConfig, name: "Aria", language: "en", relationship: "partner", interests: [] },
        });
    });
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
        MotionGlobalConfig.skipAnimations = false;
    });

    it("does not render the whole chat scene on each keystroke", async () => {
        render(<FakeChatScene onComplete={vi.fn()} />);
        await advance(720);
        const rendersBefore = useSoundManager.mock.calls.length;
        const textBefore = inputText();

        // act() joins all updates inside it, so step in less than one keystroke
        for (let i = 0; i < 30; i++) await advance(20);

        expect(inputText()!.length).toBeGreaterThan(textBefore!.length + 4);
        expect(useSoundManager.mock.calls.length).toBe(rendersBefore);
    });

    it("clears the input bar once the message is sent", async () => {
        render(<FakeChatScene onComplete={vi.fn()} />);
        for (let i = 0; i < 200 && !screen.queryByText("Delivered"); i++) await advance(100);
        expect(screen.getByText("Delivered")).toBeInTheDocument();
        expect(inputText()).toBe("Message...");
    });

    it("picks the drift of a floating heart once", () => {
        const onComplete = vi.fn();
        const { rerender } = render(<FakeChatScene onComplete={onComplete} />);
        fireEvent.click(screen.getByRole("button", { name: /burst hearts/i }), { detail: 0 });
        expect(screen.getAllByTestId("floating-heart")).toHaveLength(6);

        const random = vi.spyOn(Math, "random");
        rerender(<FakeChatScene onComplete={onComplete} />);
        expect(random).not.toHaveBeenCalled();
    });

    it("removes finished trail emojis together with the next new one", () => {
        const onRender = vi.fn();
        const { container } = render(<Profiler id="trail" onRender={onRender}><EmojiCursorTrail /></Profiler>);
        const moves = 60;
        onRender.mockClear();
        for (let i = 0; i < moves; i++) {
            act(() => {
                const event = new MouseEvent("pointermove", { clientX: i * 30, clientY: 50 });
                Object.defineProperty(event, "pointerType", { value: "mouse" });
                window.dispatchEvent(event);
                vi.advanceTimersByTime(20);
            });
            act(() => { vi.advanceTimersByTime(44); });
        }
        expect(container.querySelectorAll("span").length).toBeGreaterThan(10);
        expect(onRender.mock.calls.length).toBeLessThan(moves + 5);

        act(() => { vi.advanceTimersByTime(1500); });
        expect(container.querySelectorAll("span")).toHaveLength(0);
        expect(onRender.mock.calls.length).toBeLessThan(moves + 5);
    });

    it("keeps the cursor trail as it is when an unrelated setting changes", () => {
        const onRender = vi.fn();
        render(<Profiler id="trail" onRender={onRender}><EmojiCursorTrail /></Profiler>);
        onRender.mockClear();
        act(() => useBirthdayStore.setState((state) => ({ config: { ...state.config, customMessage: "Hello" } })));
        expect(onRender).not.toHaveBeenCalled();
    });

    it("caps the floating emojis when the cake is clicked many times", () => {
        const { container } = render(<MainBirthday />);
        const floating = () => container.querySelectorAll(".fixed.z-50.text-5xl").length;
        const cake = screen.getByRole("button", { name: /click/i });
        for (let i = 0; i < 50; i++) fireEvent.click(cake);
        expect(floating()).toBe(12);
    });

    it("keeps the cap while the cake is clicked for several seconds", async () => {
        MotionGlobalConfig.skipAnimations = false;
        const { container } = render(<MainBirthday />);
        const floating = () => container.querySelectorAll(".fixed.z-50.text-5xl").length;
        const cake = screen.getByRole("button", { name: /click/i });
        let most = 0;
        for (let i = 0; i < 80; i++) {
            fireEvent.click(cake);
            await advance(100);
            most = Math.max(most, floating());
        }
        expect(most).toBe(12);
        // New emojis still appear once old ones are gone
        expect(floating()).toBeGreaterThan(0);

        await advance(3000);
        expect(floating()).toBe(0);
    });
});
