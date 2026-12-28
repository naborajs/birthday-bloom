import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhotoGallery } from "@/components/birthday/PhotoGallery";
import { advance, LANGUAGES, RELATIONSHIPS, SCRIPT, setConfig, stubMatchMedia, stubObserver } from "./helpers";

vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const PHOTOS = ["https://photos.test/a.jpg", "https://photos.test/b.jpg", "https://photos.test/c.jpg"];
const DRIVE = "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view";
let showOnScreen: (visible: boolean) => void;

beforeEach(() => { vi.useFakeTimers(); showOnScreen = stubObserver(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); window.innerWidth = 1024; });

const pressed = () => screen.getAllByRole("button", { pressed: true }).map((button) => button.getAttribute("aria-label"));
const main = () => document.querySelector<HTMLImageElement>("img.max-h-\\[75vh\\]")!;

describe("PhotoGallery", () => {
    it.each(LANGUAGES)("invites to make memories when there are no photos in %s", (language) => {
        setConfig({ language, photos: undefined } as never);
        const { container } = render(<PhotoGallery />);
        expect(container.querySelector("img")).toBeNull();
        expect(container.querySelector("p")!.textContent).toMatch(SCRIPT[language]);
    });

    it.each(LANGUAGES)("writes captions for each relationship in %s", (language) => {
        const captions = RELATIONSHIPS.map((relationship) => {
            setConfig({ language, relationship, photos: PHOTOS });
            const { unmount } = render(<PhotoGallery />);
            const caption = main().alt;
            unmount();
            return caption;
        });
        expect(new Set(captions).size).toBe(3);
        expect(captions.every((caption) => SCRIPT[language].test(caption))).toBe(true);
    });

    it("prefers captions from the settings", () => {
        setConfig({ language: "en", photos: PHOTOS, photoCaptions: ["Lake", "", "Sea"] });
        render(<PhotoGallery />);
        expect(main().alt).toBe("Lake");
        fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
        expect(main().alt).toBe("Sea");
        fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
        expect(main().alt).toBe("Lake");
        expect(screen.getByRole("status")).toHaveTextContent("1 / 3: Lake");
    });

    it.each([["fast", 4_500], ["moderate", 6_000], ["slow", 8_500]] as const)("advances on its own at %s speed, only on screen", (animationSpeed, delay) => {
        setConfig({ language: "en", photos: PHOTOS, animationSpeed });
        render(<PhotoGallery />);
        advance(delay * 2);
        expect(main().src).toBe(PHOTOS[0]);
        showOnScreen(true);
        advance(delay);
        expect(main().src).toBe(PHOTOS[1]);
        act(() => screen.getByRole("button", { name: "Next photo" }).focus());
        advance(delay);
        expect(main().src).toBe(PHOTOS[1]);
        showOnScreen(false);
        advance(delay * 2);
        expect(main().src).toBe(PHOTOS[1]);
    });

    it("advances without IntersectionObserver", () => {
        Reflect.deleteProperty(window, "IntersectionObserver");
        setConfig({ language: "en", photos: PHOTOS, animationSpeed: "moderate" });
        vi.stubGlobal("IntersectionObserver", undefined);
        // framer-motion needs the observer for whileInView, so only the gallery's own check runs without it
        const { unmount } = render(<PhotoGallery />);
        advance(6_000);
        expect(main().src).toBe(PHOTOS[1]);
        unmount();
        vi.unstubAllGlobals();
    });

    it("keeps the shape of a loaded photo", () => {
        setConfig({ language: "en", photos: PHOTOS });
        render(<PhotoGallery />);
        const photo = main();
        fireEvent.load(photo);
        expect(photo.parentElement).not.toHaveStyle({ aspectRatio: "2" });
        Object.defineProperties(photo, { naturalWidth: { value: 800 }, naturalHeight: { value: 400 } });
        fireEvent.load(photo);
        expect(photo.parentElement!.style.aspectRatio).toMatch(/^2/);
    });

    it("tries the Drive thumbnail and then shows the caption for a broken photo", () => {
        setConfig({ language: "en", photos: [DRIVE], photoCaptions: ["Lake"] });
        render(<PhotoGallery />);
        fireEvent.error(main());
        expect(main().src).toContain("drive.google.com/thumbnail");
        fireEvent.error(main());
        expect(main()).toBeNull();
        expect(screen.getAllByText("Lake").length).toBeGreaterThan(1);
    });

    it("dims a broken preview after trying its thumbnail", () => {
        setConfig({ language: "en", photos: [DRIVE, PHOTOS[0]], photoCaptions: [] });
        render(<PhotoGallery />);
        const [drive, plain] = screen.getAllByRole("button", { name: /^View photo/ }).map((button) => button.querySelector("img")!);
        fireEvent.error(drive);
        expect(drive.src).toContain("thumbnail");
        expect(drive.style.opacity).toBe("");
        fireEvent.error(drive);
        expect(drive.style.opacity).toBe("0.4");
        fireEvent.error(plain);
        expect(plain.style.opacity).toBe("0.4");
    });

    it("tilts with a mouse and settles when it leaves", () => {
        stubMatchMedia((query) => query.includes("pointer:fine"));
        setConfig({ language: "en", photos: PHOTOS });
        const { container, unmount } = render(<PhotoGallery />);
        const card = container.querySelector(".group")!;
        const measure = vi.spyOn(card, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 200, height: 200 } as DOMRect);
        fireEvent.mouseMove(card, { clientX: 150, clientY: 150 });
        fireEvent.mouseMove(card, { clientX: 160, clientY: 150 });
        expect(measure).toHaveBeenCalledTimes(1);
        act(() => { window.dispatchEvent(new Event("scroll")); });
        fireEvent.mouseMove(card, { clientX: 170, clientY: 150 });
        expect(measure).toHaveBeenCalledTimes(2);
        fireEvent.mouseLeave(card);
        fireEvent.mouseEnter(card);
        expect(measure).toHaveBeenCalledTimes(3);
        unmount();
    });

    it("does not follow touch input", () => {
        window.innerWidth = 400;
        setConfig({ language: "en", photos: PHOTOS });
        const { container } = render(<PhotoGallery />);
        const card = container.querySelector(".group")!;
        const measure = vi.spyOn(card, "getBoundingClientRect");
        fireEvent.mouseEnter(card);
        fireEvent.mouseMove(card, { clientX: 1, clientY: 1 });
        expect(measure).not.toHaveBeenCalled();
    });

    it("moves with the arrow keys and keeps focus in the previews", () => {
        setConfig({ language: "en", photos: PHOTOS, photoCaptions: ["A", "B", "C"] });
        const { container } = render(<PhotoGallery />);
        const section = container.querySelector("section")!;
        fireEvent.keyDown(section, { key: "ArrowRight" });
        expect(main().alt).toBe("A");
        showOnScreen(true);
        fireEvent.keyDown(section, { key: "ArrowRight", shiftKey: true });
        fireEvent.keyDown(section, { key: "Enter" });
        expect(main().alt).toBe("A");
        fireEvent.keyDown(section, { key: "ArrowRight" });
        expect(main().alt).toBe("B");
        const previews = screen.getAllByRole("button", { name: /^View photo/ });
        fireEvent.keyDown(previews[0], { key: "ArrowLeft" });
        expect(previews[2]).toHaveFocus();
        expect(pressed()).toEqual(["View photo 3: C"]);
        fireEvent.click(previews[1]);
        expect(main().alt).toBe("B");
        fireEvent.blur(section);
        expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it("opens the photo, moves in it, and closes in three ways", () => {
        setConfig({ language: "en", photos: PHOTOS, photoCaptions: ["A", "B", "C"] });
        render(<PhotoGallery />);
        const dialog = () => document.querySelector("dialog");
        const open = () => fireEvent.click(document.querySelector("[aria-haspopup=dialog]")!);
        open();
        fireEvent.click(screen.getByRole("button", { name: "Next enlarged photo" }));
        expect(dialog()!.querySelector("img")!.alt).toBe("B");
        fireEvent.click(screen.getByRole("button", { name: "Previous enlarged photo" }));
        expect(dialog()!.querySelector("img")!.alt).toBe("A");
        fireEvent.click(dialog()!.querySelector("img")!);
        expect(dialog()).not.toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Close enlarged photo view" }));
        expect(dialog()).toBeNull();
        open();
        fireEvent.click(dialog()!.querySelector(".fixed")!);
        expect(dialog()).toBeNull();
        open();
        fireEvent(dialog()!, new Event("cancel", { cancelable: true }));
        expect(dialog()).toBeNull();
    });
});
