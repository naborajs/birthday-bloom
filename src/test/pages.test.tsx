import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Index from "@/pages/Index";
import { getTranslation } from "@/i18n";
import NotFound from "@/pages/NotFound";
import { LANGUAGES, SCRIPT, setConfig, stubObserver } from "./helpers";

const Step = ({ name, next }: { name: string; next?: () => void }) => <button onClick={next}>{name}</button>;
vi.mock("@/components/birthday/SplashScreen", () => ({ SplashScreen: ({ onStart }: { onStart: () => void }) => <Step name="splash" next={onStart} /> }));
vi.mock("@/components/birthday/PasswordUnlock", () => ({ PasswordUnlock: ({ onUnlock }: { onUnlock: () => void }) => <Step name="password" next={onUnlock} /> }));
vi.mock("@/components/birthday/CinematicIntro", () => ({ CinematicIntro: ({ onComplete }: { onComplete: () => void }) => <Step name="intro" next={onComplete} /> }));
vi.mock("@/components/birthday/MainBirthday", () => ({ MainBirthday: () => <Step name="celebration" /> }));
vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

beforeEach(() => { stubObserver(); });
afterEach(() => { window.history.replaceState({}, "", "/"); window.innerWidth = 1024; vi.restoreAllMocks(); });

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("Index", () => {
    it("goes from the splash screen to the celebration", () => {
        setConfig({ language: "en", passwordRequired: false, password: "" } as never);
        render(<Index />);
        click("splash");
        click("intro");
        expect(screen.getByRole("button", { name: "celebration" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: /skip/i })).toBeNull();
    });

    it("asks for the password first when there is one", () => {
        setConfig({ language: "en", password: "tulip", passwordRequired: true });
        render(<Index />);
        click("splash");
        expect(screen.queryByRole("button", { name: "intro" })).toBeNull();
        click("password");
        expect(screen.getByRole("button", { name: "intro" })).toBeInTheDocument();
    });

    it.each([1024, 400])("skips straight to the celebration at %ipx", (width) => {
        window.innerWidth = width;
        setConfig({ language: "en", passwordRequired: false, password: "" } as never);
        render(<Index />);
        fireEvent.click(screen.getByRole("button", { name: /skip/i }));
        expect(screen.getByRole("button", { name: "celebration" })).toBeInTheDocument();
    });
});

describe("NotFound", () => {
    it.each(LANGUAGES)("explains the missing page in %s", (language) => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        setConfig({ language });
        const { unmount } = render(<MemoryRouter initialEntries={["/nowhere"]}><NotFound /></MemoryRouter>);
        const { pageNotFound, returnToHome } = getTranslation(language).common;
        expect(document.title).toBe(`404: ${pageNotFound} | Birthday Bloom`);
        expect(screen.getByRole("heading", { level: 2, name: pageNotFound })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: returnToHome })).toHaveAttribute("href", "/");
        for (const element of [...screen.getAllByRole("link"), screen.getByRole("heading", { level: 2 })])
            expect(element.textContent).toMatch(SCRIPT[language]);
        const robots = document.querySelector('meta[name="robots"]')!;
        expect(robots).toHaveAttribute("content", "noindex, follow");
        unmount();
        expect(robots).toHaveAttribute("content", "index, follow");
    });
});

describe("main", () => {
    it("starts the app and reports usage once", async () => {
        const report = vi.fn();
        vi.doMock("@/App", () => ({ default: () => <p>app is running</p> }));
        vi.doMock("@/utils/telemetry", () => ({ reportUsageStats: report }));
        const root = document.createElement("div");
        root.id = "root";
        document.body.append(root);
        await act(async () => { await import("@/main"); });
        expect(root).toHaveTextContent("app is running");
        expect(report).toHaveBeenCalledTimes(1);
        root.remove();
    });
});
