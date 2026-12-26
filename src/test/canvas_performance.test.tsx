import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeartProgression } from "@/components/birthday/HeartProgression";
import { PremiumFireworks } from "@/components/birthday/PremiumFireworks";

type Fill = { alpha: number; radius: number };

const createContext = () => {
    let radius = 0;
    const fills: Fill[] = [];
    const context = {
        fills,
        globalAlpha: 1,
        fillStyle: "",
        strokeStyle: "",
        lineWidth: 1,
        globalCompositeOperation: "source-over",
        clearRect: vi.fn(),
        setTransform: vi.fn(),
        fillRect: vi.fn(),
        beginPath: vi.fn(),
        stroke: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        drawImage: vi.fn(),
        addColorStop: vi.fn(),
        createRadialGradient: vi.fn(),
        arc: (_x: number, _y: number, r: number) => { radius = r; },
        fill: () => { fills.push({ alpha: context.globalAlpha, radius }); },
    };
    context.createRadialGradient.mockReturnValue({ addColorStop: context.addColorStop });
    return context;
};

const setViewport = (width: number, height: number, dpr = 1) => {
    vi.stubGlobal("innerWidth", width);
    vi.stubGlobal("innerHeight", height);
    vi.stubGlobal("devicePixelRatio", dpr);
};

describe("celebration canvases", () => {
    let context: ReturnType<typeof createContext>;
    let frame: FrameRequestCallback | undefined;
    let now: number;
    const nextFrame = () => {
        now += 16;
        const callback = frame;
        frame = undefined;
        act(() => callback?.(now));
    };

    beforeEach(() => {
        vi.useFakeTimers();
        now = 0;
        frame = undefined;
        context = createContext();
        vi.spyOn(performance, "now").mockImplementation(() => now);
        vi.spyOn(Math, "random").mockReturnValue(0);
        vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => context as unknown as CanvasRenderingContext2D);
        vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frame = callback; return 1; });
        vi.stubGlobal("cancelAnimationFrame", () => { frame = undefined; });
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    describe("PremiumFireworks", () => {
        const untilExplosion = () => {
            for (let i = 0; i < 400 && !context.drawImage.mock.calls.length; i += 1)
                nextFrame();
            expect(context.drawImage).toHaveBeenCalled();
        };

        it("starts particles at full life, however short that life is", () => {
            setViewport(1280, 800);
            render(<PremiumFireworks runKey={1} />);
            untilExplosion();
            context.fills.length = 0;
            nextFrame();
            // Math.random() is 0, so every particle has the shortest life and a size of 1.2.
            const cores = context.fills.filter(({ alpha, radius }) => alpha < 1 && radius < 1.25);
            expect(cores.length).toBeGreaterThanOrEqual(72);
            expect(Math.max(...cores.map(({ alpha }) => alpha))).toBeGreaterThan(0.8);
            expect(Math.max(...cores.map(({ radius }) => radius))).toBeGreaterThan(1.1);
        });

        it("draws one soft flash gradient per color and reuses it", () => {
            setViewport(1280, 800);
            render(<PremiumFireworks runKey={1} />);
            untilExplosion();
            for (let i = 0; i < 10; i += 1)
                nextFrame();
            expect(context.drawImage.mock.calls.length).toBeGreaterThan(10);
            expect(context.createRadialGradient).toHaveBeenCalledTimes(1);
            expect(context.addColorStop).toHaveBeenCalledWith(0, "rgba(255,255,255,0.45)");
        });

        it("keeps its canvas when only an address bar appears, and grows once per frame", () => {
            setViewport(390, 800);
            const { container } = render(<PremiumFireworks runKey={1} />);
            const canvas = container.querySelector("canvas")!;
            const setHeight = vi.spyOn(canvas, "height", "set");
            const resizeTo = (width: number, height: number) => {
                setViewport(width, height);
                window.dispatchEvent(new Event("resize"));
            };

            resizeTo(390, 740);
            nextFrame();
            resizeTo(390, 800);
            nextFrame();
            expect(setHeight).not.toHaveBeenCalled();

            resizeTo(800, 380);
            resizeTo(800, 390);
            expect(setHeight).not.toHaveBeenCalled();
            nextFrame();
            expect(setHeight).toHaveBeenCalledTimes(1);
            expect([canvas.width, canvas.height]).toEqual([800, 390]);
        });

        it("aims at the visible part of the screen after the window gets shorter", () => {
            setViewport(1280, 1080);
            render(<PremiumFireworks runKey={1} />);
            setViewport(1280, 390);
            window.dispatchEvent(new Event("resize"));
            act(() => vi.advanceTimersByTime(200));
            untilExplosion();
            // Math.random() is 0, so the burst is at 16% of the height: 62px here, 173px for the old height.
            const [, , y, , size] = context.drawImage.mock.calls[0];
            expect(y + size / 2).toBeLessThan(100);
        });
    });

    describe("HeartProgression", () => {
        const renderMerge = () => {
            // The merge canvas is skipped in jsdom.
            vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 Chrome");
            const { container, unmount } = render(<HeartProgression stage={4} />);
            act(() => vi.advanceTimersByTime(100));
            return { canvas: container.querySelector("canvas")!, unmount };
        };

        it("sizes its canvas to one viewport at up to 2x, and 1.5x on phones", () => {
            setViewport(1920, 1080, 3);
            const { canvas } = renderMerge();
            expect([canvas.width, canvas.height, canvas.style.width]).toEqual([3840, 2160, "1920px"]);

            setViewport(400, 800, 3);
            window.dispatchEvent(new Event("resize"));
            expect([canvas.width, canvas.height, canvas.style.width]).toEqual([600, 1200, "400px"]);
        });

        it("stops listening for resizes when it unmounts", () => {
            setViewport(1280, 800);
            const { canvas, unmount } = renderMerge();
            unmount();
            setViewport(600, 400);
            window.dispatchEvent(new Event("resize"));
            expect(canvas.width).toBe(1280);
        });
    });
});
