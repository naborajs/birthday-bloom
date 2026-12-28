import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CakeCutting } from "@/components/birthday/CakeCutting";
import { Cake3D } from "@/components/birthday/Cake3D";
import { CAKE_OPTIONS } from "@/components/birthday/CakeTypes";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";

const sounds = vi.hoisted(() => ({ playPop: vi.fn(), playReveal: vi.fn(), playBoom: vi.fn(), playWhoosh: vi.fn() }));
const confetti = vi.hoisted(() => ({ dialogCanvas: null, fireCinematicCelebration: vi.fn() }));
vi.mock("@/components/birthday/SoundManager", () => ({ useSoundManager: () => sounds }));
vi.mock("@/components/birthday/Confetti", () => ({ useConfetti: () => confetti }));

// jsdom has no WebGL. A plain canvas is enough for the context events; the scene inside it is not rendered.
const webgl = vi.hoisted(() => ({ available: true }));
vi.mock("@react-three/fiber", async (importOriginal) => {
    const { forwardRef } = await import("react");
    return {
        ...(await importOriginal<typeof import("@react-three/fiber")>()),
        Canvas: forwardRef<HTMLCanvasElement, { className?: string }>(({ className }, ref) => {
            if (!webgl.available) throw new Error("Error creating WebGL context.");
            return <canvas ref={ref} className={className} data-testid="cake-canvas" />;
        }),
    };
});

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const [chocolate] = CAKE_OPTIONS;
const openCake = () => fireEvent.click(screen.getByRole("button", { name: /Chocolate Dream/ }));
const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(async () => {
    // Loaded up front, so the lazy import does not depend on fake timers
    await import("@/components/birthday/Cake3D");
    window.IntersectionObserver = vi.fn().mockImplementation(() => ({ observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }));
    useBirthdayStore.setState((state) => ({ config: { ...state.config, language: "en", name: "Aria" } }));
    webgl.available = true;
    vi.useFakeTimers();
    vi.clearAllMocks();
});
afterEach(() => vi.useRealTimers());

describe("closing the cake dialog", () => {
    const expectSilence = async () => {
        vi.clearAllMocks();
        await advance(20_000);
        Object.values(sounds).forEach((sound) => expect(sound).not.toHaveBeenCalled());
        expect(confetti.fireCinematicCelebration).not.toHaveBeenCalled();
    };
    const blow = async () => {
        openCake();
        await advance(1000);
        click(/blow now/i);
    };
    const cut = async () => {
        await blow();
        for (const ms of [1200, 2200, 800, 800, 800]) await advance(ms);
        click(/cut the cake/i);
    };

    it.each([["blowing", blow], ["cutting", cut]])("cancels the sequence while %s", async (_phase, start) => {
        render(<CakeCutting />);
        await start();
        expect(sounds.playWhoosh).toHaveBeenCalled();
        click(/close cake experience/i);
        await expectSilence();
    });

    it("cancels the sequence when the page goes away", async () => {
        const { unmount } = render(<CakeCutting />);
        await cut();
        unmount();
        await expectSilence();
    });
});

describe("cake without WebGL", () => {
    it("shows a picture and keeps the dialog working when the 3D cake cannot start", async () => {
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
        webgl.available = false;
        render(<CakeCutting />);
        openCake();
        await advance(1000);
        const dialog = screen.getByRole("dialog", { name: "3D Cake Cutting Experience" });
        expect(dialog.querySelector("img")).toHaveAttribute("src", chocolate.image);
        expect(screen.getByRole("button", { name: /blow now/i })).toBeInTheDocument();
        consoleError.mockRestore();
    });

    it("shows a picture while the context is lost and the canvas again once it is restored", () => {
        render(<Cake3D cake={chocolate} phase="blow-intro" fallback={<img src={chocolate.image} alt={chocolate.name} />} />);
        const canvas = screen.getByTestId("cake-canvas");
        expect(screen.queryByRole("img")).not.toBeInTheDocument();

        fireEvent(canvas, new Event("webglcontextlost"));
        expect(screen.getByRole("img", { name: chocolate.name })).toBeInTheDocument();
        expect(canvas).toBeInTheDocument();
        expect(canvas).toHaveClass("invisible");

        fireEvent(canvas, new Event("webglcontextrestored"));
        expect(screen.queryByRole("img")).not.toBeInTheDocument();
        expect(canvas).not.toHaveClass("invisible");
    });
});
