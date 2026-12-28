import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeartProgression } from "@/components/birthday/HeartProgression";
import { advance, LANGUAGES, SCRIPT, setConfig, stubCanvas } from "./helpers";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); window.innerWidth = 1024; });

describe("HeartProgression", () => {
    it.each([1, 2, 3] as const)("draws %i parts of the heart", (stage) => {
        const { container } = render(<HeartProgression stage={stage} />);
        expect(container.querySelectorAll("path")).toHaveLength(stage);
    });

    it.each(LANGUAGES)("ends with a loving message in %s", (language) => {
        const onRevealComplete = vi.fn();
        setConfig({ language, name: "Aria" });
        const { container, unmount } = render(<HeartProgression stage={4} onRevealComplete={onRevealComplete} />);
        expect(container.textContent).toBe("");
        advance(4_100);
        expect(container).toHaveTextContent("Aria");
        expect(container.textContent).toMatch(SCRIPT[language]);
        expect(onRevealComplete).not.toHaveBeenCalled();
        advance(2_500);
        expect(onRevealComplete).toHaveBeenCalledTimes(1);
        unmount();

        setConfig({ language, name: "" });
        const unnamed = render(<HeartProgression stage={4} />);
        advance(7_000);
        expect(unnamed.container.textContent).toMatch(SCRIPT[language]);
        expect(unnamed.container.textContent).not.toMatch(/undefined/);
    });

    describe("trail", () => {
        // The trail is switched off in jsdom, so these tests look like a real browser
        beforeEach(() => { vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 Chrome/140"); });

        it("draws a trail behind the hearts and stops when it has faded", () => {
            const { ctx } = stubCanvas();
            const { container } = render(<HeartProgression stage={4} />);
            const canvas = container.querySelector("canvas")!;
            advance(500, 16);
            expect(canvas.width).toBe(1024);
            expect(ctx.arc).toHaveBeenCalled();
            const [x] = ctx.arc.mock.calls[0];
            expect(x).toBeLessThan(0);
            advance(4_000, 16);
            const frames = ctx.clearRect.mock.calls.length;
            advance(500, 16);
            expect(ctx.clearRect).toHaveBeenCalledTimes(frames);
        });

        it("resizes the canvas only when the window really changes", () => {
            const { ctx } = stubCanvas();
            const { container, unmount } = render(<HeartProgression stage={4} />);
            const canvas = container.querySelector("canvas")!;
            advance(400, 16);
            const setWidth = vi.spyOn(canvas, "width", "set");
            act(() => { window.dispatchEvent(new Event("resize")); });
            expect(setWidth).not.toHaveBeenCalled();
            window.innerWidth = 400;
            act(() => { window.dispatchEvent(new Event("resize")); });
            expect(setWidth).toHaveBeenCalledWith(400);
            unmount();
            const frames = ctx.clearRect.mock.calls.length;
            vi.advanceTimersByTime(500);
            expect(ctx.clearRect).toHaveBeenCalledTimes(frames);
        });

        it("still shows the hearts without a 2D canvas", () => {
            vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
            const { container } = render(<HeartProgression stage={4} />);
            advance(4_100);
            expect(container.querySelectorAll("svg").length).toBeGreaterThan(0);
        });
    });
});
