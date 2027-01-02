import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BalloonPopGame } from "@/components/birthday/BalloonPopGame";
import { Balloons } from "@/components/birthday/Balloons";
import { HeartTree } from "@/components/birthday/HeartTree";
import { MainBirthday } from "@/components/birthday/MainBirthday";
import { ShareCelebrationModal } from "@/components/birthday/ShareCelebrationModal";
import { VideoGallery } from "@/components/birthday/VideoGallery";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DEFAULT_SITE_URL } from "@/utils/urlUtils";
import { setConfig, stubObserver } from "./helpers";

// On the server a scene only knows the settings that the store was loaded with
vi.hoisted(() => { vi.stubEnv("VITE_VIDEO_1", "https://films.test/a.mp4"); });

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("rendering without a browser", () => {
    it.each([
        ["balloon game", <BalloonPopGame />, "Pop balloon 1"],
        ["balloons", <Balloons />, "<div"],
        ["tree", <HeartTree />, "Open wish leaf 1"],
        ["videos", <VideoGallery captionTracks={{ "https://films.test/a.mp4": { src: "/a.vtt", srcLang: "en", label: "English" } }} />, "<track"],
        ["share dialog", <ShareCelebrationModal isOpen onClose={vi.fn()} />, `${DEFAULT_SITE_URL}/?`],
    ])("renders the %s to text", (_name, scene, text) => {
        vi.stubGlobal("window", undefined);
        expect(renderToString(scene)).toContain(text);
    });
});

describe("ErrorBoundary", () => {
    it("offers to reload after a crash", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const reload = vi.fn();
        vi.stubGlobal("location", { reload });
        const Broken = (): never => { throw new Error("broken"); };
        render(<ErrorBoundary><Broken /></ErrorBoundary>);
        fireEvent.click(screen.getByRole("button", { name: "Reload Page" }));
        expect(reload).toHaveBeenCalledTimes(1);
    });
});

describe("MainBirthday background", () => {
    it("follows the mouse", async () => {
        stubObserver();
        setConfig({ language: "en", relationship: "partner", interests: [] });
        const { container } = render(<MainBirthday />);
        fireEvent.mouseMove(container.firstElementChild!, { clientX: 900, clientY: 700 });
        const layer = container.querySelector<HTMLElement>("header > div")!;
        await waitFor(() => expect(layer.style.transform).toMatch(/translate/));
    });
});
