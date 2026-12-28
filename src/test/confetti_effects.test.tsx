import { act, render } from "@testing-library/react";
import confetti from "canvas-confetti";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useConfetti } from "@/components/birthday/Confetti";
import { setConfig } from "./helpers";

const dialogFire = vi.hoisted(() => Object.assign(vi.fn(), { reset: vi.fn() }));
vi.mock("canvas-confetti", () => ({ default: Object.assign(vi.fn(), { create: () => dialogFire }) }));

let effects: ReturnType<typeof useConfetti>;
const Host = ({ dialog = false }: { dialog?: boolean }) => {
    effects = useConfetti();
    return dialog ? effects.dialogCanvas : null;
};
const particles = (fire = vi.mocked(confetti) as unknown as ReturnType<typeof vi.fn>) =>
    fire.mock.calls.map(([options]) => options.particleCount as number);
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); setConfig({ reducedMotion: false }); });
afterEach(() => { vi.useRealTimers(); window.innerWidth = 1024; });

describe("useConfetti", () => {
    it("fires less confetti on phones and with reduced motion", () => {
        const count = () => {
            vi.mocked(confetti).mockClear();
            const { unmount } = render(<Host />);
            effects.fireConfetti();
            effects.firePop();
            effects.fireStars();
            unmount();
            return particles();
        };
        expect(count()).toEqual([100, 40, 50]);
        window.innerWidth = 400;
        expect(count()).toEqual([30, 18, 24]);
        setConfig({ reducedMotion: true });
        expect(count()).toEqual([15, 10, 10]);
    });

    it.each([[1024, 3, 2_000], [400, 2, 1_200]])("runs the cannon for a limited time at %ipx", (width, amount, duration) => {
        window.innerWidth = width;
        render(<Host />);
        effects.fireCannon();
        advance(duration + 100);
        const fired = particles();
        expect(new Set(fired)).toEqual(new Set([amount]));
        advance(1_000);
        expect(particles()).toHaveLength(fired.length);
    });

    it("skips the cannon with reduced motion", () => {
        setConfig({ reducedMotion: true });
        render(<Host />);
        effects.fireCannon();
        expect(confetti).not.toHaveBeenCalled();
    });

    it.each([[1024, [125, 125, 75, 110], 2], [400, [60, 60, 35, 50], 1]])("celebrates with bursts and then glitter at %ipx", (width, bursts, glitter) => {
        window.innerWidth = width;
        render(<Host />);
        effects.fireCinematicCelebration();
        advance(4_000);
        const fired = particles();
        expect(fired.filter((amount) => amount > 2)).toEqual(bursts);
        expect(fired.at(-1)).toBe(glitter);
        advance(1_000);
        expect(particles()).toHaveLength(fired.length);
    });

    it("celebrates with one small burst with reduced motion", () => {
        setConfig({ reducedMotion: true });
        render(<Host />);
        effects.fireCinematicCelebration();
        advance(4_000);
        expect(particles()).toEqual([25]);
    });

    it("draws inside an open dialog and stops when it closes", () => {
        const { rerender } = render(<Host dialog />);
        effects.fireConfetti();
        effects.fireStars();
        effects.fireCinematicCelebration();
        expect(confetti).not.toHaveBeenCalled();
        advance(200);
        const fired = dialogFire.mock.calls.length;
        rerender(<Host />);
        expect(dialogFire.reset).toHaveBeenCalled();
        advance(4_000);
        expect(dialogFire).toHaveBeenCalledTimes(fired);
        expect(confetti).not.toHaveBeenCalled();
    });

    it("stops everything when the page goes away", () => {
        const { unmount } = render(<Host />);
        effects.fireCannon();
        effects.fireCinematicCelebration();
        const fired = particles().length;
        unmount();
        advance(4_000);
        expect(particles()).toHaveLength(fired);
    });
});
