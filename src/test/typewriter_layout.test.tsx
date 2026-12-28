import { render, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { TypeWriter } from "@/components/birthday/TypeWriter";

describe("TypeWriter before typing starts", () => {
    it("reserves the final text box without exposing it to screen readers", () => {
        const { container } = render(<TypeWriter text="Happy Birthday" delay={1000} />);

        expect(container.textContent).toBe("Happy Birthday");
        expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
        expect(container.querySelector(".sr-only")).toBeNull();
        expect(container.querySelector(".invisible")?.textContent).toBe("Happy Birthday");
    });
});

describe("TypeWriter while typing", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("keeps the reserved text box once typing starts, with the typed text over it", () => {
        const { container } = render(<TypeWriter text="Happy Birthday" delay={0} speed={1000} />);

        act(() => {
            vi.advanceTimersByTime(1);
        });

        expect(container.querySelector(".invisible")?.textContent).toBe("Happy Birthday");
        expect(container.querySelector(".col-start-1.row-start-1:not(.invisible)")).not.toBeNull();
        expect(container.querySelector(".sr-only")?.textContent).toBe("Happy Birthday");
    });
});
