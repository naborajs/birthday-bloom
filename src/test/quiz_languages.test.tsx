import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BirthdayQuiz } from "@/components/birthday/BirthdayQuiz";
import { advance, LANGUAGES, SCRIPT, setConfig, stubObserver } from "./helpers";

const confetti = vi.hoisted(() => ({ fireCannon: vi.fn(), fireStars: vi.fn() }));
vi.mock("@/components/birthday/Confetti", () => ({ useConfetti: () => confetti }));
vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); stubObserver(); });
afterEach(() => { vi.useRealTimers(); });

const answer = (option: number) => {
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^Option ${option}:`) }));
    const said = screen.getByRole("status").textContent;
    advance(2_300);
    return said;
};

describe("BirthdayQuiz", () => {
    it.each(LANGUAGES)("counts a perfect round and starts over in %s", (language) => {
        setConfig({ language, relationship: "partner", interests: ["car", "coding"], name: "Aria" });
        const { container } = render(<BirthdayQuiz />);
        // The supercar is the only right answer in second place
        const said = [3, 3, 2, 3, 3, 3].map(answer);
        expect(said.every((text) => text?.match(SCRIPT[language]))).toBe(true);
        expect(container).toHaveTextContent("6/6");
        expect(confetti.fireCannon).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole("button"));
        expect(confetti.fireStars).toHaveBeenCalledTimes(1);
        expect(screen.getAllByRole("button")).toHaveLength(4);
    });

    it.each(LANGUAGES)("gives no point for wrong answers and works without a name in %s", (language) => {
        setConfig({ language, relationship: "friend", interests: [], name: "" });
        const { container } = render(<BirthdayQuiz />);
        [1, 1, 1].forEach(answer);
        expect(container).toHaveTextContent("0/3");
        expect(container.textContent).not.toMatch(/undefined/);
    });

    it("ignores a second answer to the same question", () => {
        setConfig({ language: "en", relationship: "friend", interests: undefined, name: "Aria" });
        render(<BirthdayQuiz />);
        const right = screen.getByRole("button", { name: /^Option 3:/ });
        fireEvent.click(screen.getByRole("button", { name: /^Option 1:/ }));
        expect(right).toBeDisabled();
        fireEvent.click(right);
        advance(2_300);
        expect(screen.getByText("Score: 0")).toBeInTheDocument();
    });
});
