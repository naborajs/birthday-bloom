import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";

const confettiMock = vi.hoisted(() => {
    const fn = vi.fn();
    (fn as unknown as { create: () => unknown }).create = vi.fn(() => fn);
    return fn;
});

vi.mock("canvas-confetti", () => ({ default: confettiMock }));

import { useConfetti } from "@/components/birthday/Confetti";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";

describe("useConfetti mobile particle cap", () => {
    const originalWidth = window.innerWidth;
    const originalReducedMotion = useBirthdayStore.getState().config.reducedMotion;

    beforeEach(() => {
        confettiMock.mockClear();
        // Pin reduced motion off so VITE_REDUCED_MOTION=true cannot change the mobile cap
        useBirthdayStore.setState((state) => ({ config: { ...state.config, reducedMotion: false } }));
        Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    });

    afterEach(() => {
        useBirthdayStore.setState((state) => ({ config: { ...state.config, reducedMotion: originalReducedMotion } }));
        Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
    });

    it("caps a caller-supplied particleCount on mobile", () => {
        const { result } = renderHook(() => useConfetti());
        result.current.fireConfetti({ particleCount: 400 });
        expect(confettiMock).toHaveBeenCalledWith(expect.objectContaining({ particleCount: 30 }));
    });
});
