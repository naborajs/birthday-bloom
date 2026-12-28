import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";

const confettiMock = vi.hoisted(() => {
    const fn = vi.fn();
    (fn as unknown as { create: () => unknown }).create = vi.fn(() => fn);
    return fn;
});

vi.mock("canvas-confetti", () => ({ default: confettiMock }));

import { useConfetti } from "@/components/birthday/Confetti";

describe("useConfetti mobile particle cap", () => {
    const originalWidth = window.innerWidth;

    beforeEach(() => {
        confettiMock.mockClear();
        Object.defineProperty(window, "innerWidth", { configurable: true, value: 375 });
    });

    afterEach(() => {
        Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
    });

    it("caps a caller-supplied particleCount on mobile", () => {
        const { result } = renderHook(() => useConfetti());
        result.current.fireConfetti({ particleCount: 400 });
        expect(confettiMock).toHaveBeenCalledWith(expect.objectContaining({ particleCount: 30 }));
    });
});
