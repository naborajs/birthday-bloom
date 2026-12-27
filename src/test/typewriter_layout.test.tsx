import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { TypeWriter } from "@/components/birthday/TypeWriter";

describe("TypeWriter before typing starts", () => {
    it("reserves the final text box without exposing it to screen readers", () => {
        const { container } = render(<TypeWriter text="Happy Birthday" delay={1000} />);

        expect(container.textContent).toBe("Happy Birthday");
        expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
        expect(container.querySelector(".sr-only")).toBeNull();
    });
});
