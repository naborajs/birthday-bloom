import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { FinalSurprise } from "@/components/birthday/FinalSurprise";
import { LANGUAGES, SCRIPT, setConfig, stubObserver } from "./helpers";

beforeEach(() => { stubObserver(); });
afterEach(() => { window.innerWidth = 1024; });

const PHOTO = "https://photos.test/photo.jpg";
const memories = [{ text: "The lake", image: PHOTO }, { text: "No picture", image: "" }, { text: "", image: PHOTO }];

describe("FinalSurprise", () => {
    it.each(LANGUAGES)("shows memories and a video in %s", (language) => {
        setConfig({ language, name: "Aria", specialMemories: memories, finalVideoUrl: "https://youtu.be/dQw4w9WgXcQ" } as never);
        const { container } = render(<FinalSurprise />);
        const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
        expect(headings).toHaveLength(3);
        expect(headings.every((text) => SCRIPT[language].test(text!))).toBe(true);
        expect(screen.getByText("The lake")).toBeInTheDocument();
        expect(screen.getByText("No picture")).toBeInTheDocument();
        expect(screen.getAllByRole("img", { name: "The lake" })).toHaveLength(1);
        const src = new URL(container.querySelector("iframe")!.src);
        expect(src.searchParams.get("autoplay")).toBe("0");
        expect(src.searchParams.get("controls")).toBe("1");
    });

    it.each(LANGUAGES)("works without a name, memories or video in %s", (language) => {
        window.innerWidth = 400;
        setConfig({ language, name: "", specialMemories: undefined, finalVideoUrl: "", favoriteColor: "", relationship: undefined, gender: undefined, interests: undefined } as never);
        const { container } = render(<FinalSurprise />);
        expect(container.querySelector("iframe, video, img")).toBeNull();
        expect(container.textContent).toMatch(SCRIPT[language]);
        expect(container.textContent).not.toMatch(/undefined|, \./);
    });

    it("plays a direct video file in the page", () => {
        setConfig({ language: "en", finalVideoUrl: "https://photos.test/film.mp4", specialMemories: [] });
        const { container } = render(<FinalSurprise />);
        expect(container.querySelector("video")).toHaveAttribute("src", "https://photos.test/film.mp4");
    });

    it("tries the Drive thumbnail before it dims a broken memory", () => {
        window.innerWidth = 400;
        setConfig({ language: "en", specialMemories: [
            { text: "Drive", image: "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view" },
            { text: "Broken", image: PHOTO },
        ] });
        render(<FinalSurprise />);
        const drive = screen.getByRole<HTMLImageElement>("img", { name: "Drive" });
        fireEvent.error(drive);
        expect(drive.src).toContain("thumbnail");
        const broken = screen.getByRole("img", { name: "Broken" });
        fireEvent.error(broken);
        expect(broken).toHaveStyle({ opacity: "0.35" });
    });
});
