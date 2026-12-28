import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import fs from "fs";
import path from "path";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const ProblemChild = ({ shouldThrow }: { shouldThrow: boolean }) => {
    if (shouldThrow) {
        throw new Error("Simulated render error for ErrorBoundary test");
    }
    return <div>Normal content</div>;
};

describe("ErrorBoundary", () => {
    let consoleSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        consoleSpy.mockRestore();
    });

    it("renders children without an alert when nothing throws", () => {
        render(
            <ErrorBoundary>
                <ProblemChild shouldThrow={false} />
            </ErrorBoundary>
        );

        expect(screen.getByText("Normal content")).toBeInTheDocument();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("announces the fallback with role=alert when a child throws", () => {
        render(
            <ErrorBoundary>
                <ProblemChild shouldThrow={true} />
            </ErrorBoundary>
        );

        const alert = screen.getByRole("alert");
        expect(alert).toHaveTextContent("Oops! Something went wrong");
        expect(alert).toHaveTextContent(
            "An unexpected error occurred while loading this page."
        );
        expect(
            screen.getByRole("button", { name: /reload page/i })
        ).toBeInTheDocument();
        expect(screen.queryByText("Normal content")).not.toBeInTheDocument();
    });

    it("renders a caller-supplied fallback instead of the default alert", () => {
        render(
            <ErrorBoundary fallback={<div>Custom error view</div>}>
                <ProblemChild shouldThrow={true} />
            </ErrorBoundary>
        );

        expect(screen.getByText("Custom error view")).toBeInTheDocument();
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
});

describe("main.tsx error boundary wiring", () => {
    const mainSource = fs.readFileSync(
        path.resolve(__dirname, "../main.tsx"),
        "utf-8"
    );

    it("reuses the shared ErrorBoundary instead of defining its own", () => {
        expect(mainSource).not.toContain("GlobalErrorBoundary");
        expect(mainSource).toContain(
            'import { ErrorBoundary } from "./components/ErrorBoundary";'
        );
        expect(mainSource).toMatch(/<ErrorBoundary>\s*<App \/>\s*<\/ErrorBoundary>/);
    });

    it("keeps the usage stats reporting call", () => {
        expect(mainSource).toContain("void reportUsageStats();");
    });
});
