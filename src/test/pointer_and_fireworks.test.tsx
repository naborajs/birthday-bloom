import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmojiCursorTrail } from "@/components/birthday/EmojiCursorTrail";
import { PremiumFireworks } from "@/components/birthday/PremiumFireworks";
import { advance, setConfig, stubCanvas } from "./helpers";

const motionPreference = vi.hoisted(() => ({ reduced: false }));
vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    useReducedMotion: () => motionPreference.reduced,
}));

beforeEach(() => { vi.useFakeTimers(); motionPreference.reduced = false; });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); window.innerWidth = 1024; window.innerHeight = 768; });

const move = (x: number, y = 0, pointerType = "mouse") => {
    const event = new MouseEvent("pointermove", { clientX: x, clientY: y });
    Object.defineProperty(event, "pointerType", { value: pointerType });
    act(() => { window.dispatchEvent(event); });
};

describe("EmojiCursorTrail", () => {
    beforeEach(() => { setConfig({ relationship: "partner" }); });
    const emojis = (container: HTMLElement) => container.querySelectorAll("span").length;

    it("follows the mouse but not a finger", () => {
        const { container } = render(<EmojiCursorTrail />);
        move(100, 100, "touch");
        advance(50, 16);
        expect(emojis(container)).toBe(0);
        move(100, 100);
        move(110, 100);
        advance(50, 16);
        expect(emojis(container)).toBe(1);
        advance(50, 16);
        move(111, 100);
        advance(50, 16);
        expect(emojis(container)).toBe(1);
        move(400, 100);
        advance(50, 16);
        expect(emojis(container)).toBe(2);
        advance(10_000);
        expect(emojis(container)).toBe(0);
    });

    it("stops when the pointer leaves or the component goes away", () => {
        const { container, unmount } = render(<EmojiCursorTrail />);
        move(100, 100);
        fireEvent.blur(window);
        advance(50, 16);
        expect(emojis(container)).toBe(0);
        move(200, 100);
        const cancel = vi.spyOn(window, "cancelAnimationFrame");
        unmount();
        expect(cancel).toHaveBeenCalled();
    });

    it("stays off on phones and with reduced motion", () => {
        window.innerWidth = 400;
        expect(render(<EmojiCursorTrail />).container).toBeEmptyDOMElement();
        window.innerWidth = 1024;
        motionPreference.reduced = true;
        expect(render(<EmojiCursorTrail />).container).toBeEmptyDOMElement();
    });
});

describe("PremiumFireworks", () => {
    it.each([1024, 400])("launches, explodes, fades and then stops at %ipx", (width) => {
        window.innerWidth = width;
        const { ctx } = stubCanvas();
        render(<PremiumFireworks runKey={1} />);
        advance(1_500, 16);
        expect(ctx.lineTo).toHaveBeenCalled();
        expect(ctx.drawImage).toHaveBeenCalled();
        advance(20_000, 16);
        const frames = ctx.fillRect.mock.calls.length;
        advance(500, 16);
        expect(ctx.fillRect).toHaveBeenCalledTimes(frames);
    });

    it("grows with the window but ignores a phone's address bar", () => {
        stubCanvas();
        const { container } = render(<PremiumFireworks runKey={1} />);
        const canvas = container.querySelector("canvas")!;
        const resizeTo = (height: number) => {
            window.innerHeight = height;
            act(() => { window.dispatchEvent(new Event("resize")); });
            advance(50, 16);
            return canvas.height;
        };
        expect(resizeTo(700)).toBe(768);
        expect(resizeTo(900)).toBe(900);
    });

    it("draws one to one when the pixel ratio is unknown", () => {
        stubCanvas();
        vi.stubGlobal("devicePixelRatio", 0);
        const { container } = render(<PremiumFireworks runKey={1} />);
        expect(container.querySelector("canvas")).toHaveProperty("width", 1024);
        vi.unstubAllGlobals();
    });

    it("cleans up when it goes away in the middle of a show", () => {
        const { ctx } = stubCanvas();
        const { unmount } = render(<PremiumFireworks runKey={1} />);
        advance(500, 16);
        unmount();
        const frames = ctx.fillRect.mock.calls.length;
        vi.advanceTimersByTime(1_000);
        expect(ctx.fillRect).toHaveBeenCalledTimes(frames);
    });

    it("does nothing without a run, a 2D canvas, or with reduced motion", () => {
        const { getContext } = stubCanvas();
        render(<PremiumFireworks runKey={0} />);
        motionPreference.reduced = true;
        render(<PremiumFireworks runKey={1} />);
        expect(getContext).not.toHaveBeenCalled();
        motionPreference.reduced = false;
        getContext.mockReturnValue(null);
        const raf = vi.spyOn(window, "requestAnimationFrame");
        render(<PremiumFireworks runKey={1} />);
        expect(raf).not.toHaveBeenCalled();
    });

    it("still explodes when a flash cannot be drawn in advance", () => {
        const { ctx, getContext } = stubCanvas();
        getContext.mockReturnValueOnce(ctx as unknown as null).mockReturnValue(null);
        render(<PremiumFireworks runKey={1} />);
        advance(2_000, 16);
        expect(ctx.createRadialGradient).not.toHaveBeenCalled();
        expect(ctx.drawImage).toHaveBeenCalled();
    });
});
