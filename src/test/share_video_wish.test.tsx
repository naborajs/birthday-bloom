import { forwardRef, type ComponentProps, type ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { MotionValue } from "framer-motion";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShareCelebrationModal } from "@/components/birthday/ShareCelebrationModal";
import { VideoGallery } from "@/components/birthday/VideoGallery";
import { WishDeck } from "@/components/birthday/WishDeck";
import { advance, LANGUAGES, RELATIONSHIPS, SCRIPT, setConfig, stubObserver } from "./helpers";

type DragEnd = (event: unknown, info: { offset: { x: number }; velocity: { x: number } }) => void;
const card = vi.hoisted(() => ({ x: undefined as MotionValue<number> | undefined, end: undefined as DragEnd | undefined }));

// jsdom has no layout, so a drag is replayed through the handler that framer-motion would call
vi.mock("framer-motion", async (original) => {
    const actual = await original<typeof import("framer-motion")>();
    const Div = forwardRef<HTMLDivElement, ComponentProps<typeof actual.motion.div>>((props, ref) => {
        if (props.onDragEnd) {
            card.end = props.onDragEnd as unknown as DragEnd;
            card.x = props.style!.x as MotionValue<number>;
        }
        return <actual.motion.div {...props} ref={ref} />;
    });
    return {
        ...actual,
        motion: new Proxy(actual.motion, { get: (target, key) => key === "div" ? Div : Reflect.get(target, key) }),
        AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
    };
});

beforeEach(() => { vi.useFakeTimers(); stubObserver(); });
afterEach(() => {
    vi.useRealTimers(); vi.restoreAllMocks(); window.innerWidth = 1024;
    Reflect.deleteProperty(navigator, "share"); Reflect.deleteProperty(navigator, "clipboard");
});

const define = (key: string, value: unknown) => Object.defineProperty(navigator, key, { configurable: true, value });
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(0); });
const linkField = () => screen.getByLabelText<HTMLInputElement>("Celebration Share URL");

describe("ShareCelebrationModal", () => {
    it.each(LANGUAGES)("shares in %s, with and without a name", async (language) => {
        const open = vi.spyOn(window, "open").mockReturnValue(null);
        const share = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error("cancelled"));
        define("share", share);
        define("clipboard", { writeText: vi.fn().mockResolvedValueOnce(undefined).mockRejectedValue(new Error("blocked")) });
        for (const name of ["Aria", ""]) {
            setConfig({ language, name, senderName: "", relationship: undefined } as never);
            const { unmount } = render(<ShareCelebrationModal isOpen onClose={vi.fn()} />);
            open.mockClear();
            for (const channel of ["WhatsApp", "X / Twitter", "Telegram", "Facebook", "LinkedIn"]) fireEvent.click(screen.getByRole("button", { name: `Share via ${channel}`, hidden: true }));
            expect(open.mock.calls.map(([url]) => new URL(String(url)).hostname)).toEqual(["api.whatsapp.com", "twitter.com", "t.me", "www.facebook.com", "www.linkedin.com"]);
            const text = new URL(String(open.mock.calls[1][0])).searchParams.get("text")!;
            expect(text).toMatch(SCRIPT[language]);
            expect(text.includes("Aria")).toBe(name === "Aria");
            fireEvent.click(screen.getByLabelText("Copy share link"));
            await settle();
            expect(document.querySelector('p[role="status"]')!.textContent).toMatch(SCRIPT[language]);
            advance(3_000);
            const native = Array.from(document.querySelectorAll("dialog button")).at(-1)!;
            fireEvent.click(native);
            await settle();
            expect(share).toHaveBeenLastCalledWith({ title: `Birthday Bloom — ${name || "Magical Celebration"}`, text, url: linkField().value });
            unmount();
        }
        expect(share).toHaveBeenCalledTimes(2);
    });

    it.each(LANGUAGES)("builds a new surprise in %s", (language) => {
        setConfig({ language, name: "Aria", senderName: "Sam", relationship: "friend" });
        render(<ShareCelebrationModal isOpen onClose={vi.fn()} />);
        fireEvent.click(document.getElementById("customize-tab")!);
        const [name, sender] = document.querySelectorAll<HTMLInputElement>('#share-panel input:not([readonly])');
        const [relationship, chosenLanguage] = document.querySelectorAll("select");
        expect(document.querySelector("label")!.textContent).toMatch(SCRIPT[language]);
        fireEvent.change(name, { target: { value: " Bo " } });
        fireEvent.change(sender, { target: { value: "Kim" } });
        fireEvent.change(relationship, { target: { value: "mentor" } });
        fireEvent.change(chosenLanguage, { target: { value: "hi" } });
        expect(Object.fromEntries(new URL(linkField().value).searchParams)).toMatchObject({ name: "Bo", sender: "Kim", rel: "mentor", lang: "hi" });
    });

    it("copies the link when the share menu is no longer available", async () => {
        define("share", vi.fn());
        const writeText = vi.fn().mockResolvedValue(undefined);
        define("clipboard", { writeText });
        setConfig({ language: "en", name: "Aria" });
        render(<ShareCelebrationModal isOpen onClose={vi.fn()} />);
        const native = Array.from(document.querySelectorAll("dialog button")).at(-1)!;
        Reflect.deleteProperty(navigator, "share");
        fireEvent.click(native);
        await settle();
        expect(writeText).toHaveBeenCalledWith(linkField().value);
        fireEvent.click(document.getElementById("customize-tab")!);
        fireEvent.click(document.getElementById("share-tab")!);
        expect(document.getElementById("share-tab")).toHaveAttribute("aria-selected", "true");
    });

    it("switches tabs with the arrow, Home and End keys only", () => {
        setConfig({ language: "en", name: "Aria" });
        render(<ShareCelebrationModal isOpen onClose={vi.fn()} />);
        const selected = () => document.querySelector('[role="tab"][aria-selected="true"]')!.id;
        const press = (key: string, extra = {}) => { fireEvent.keyDown(document.getElementById(selected())!, { key, ...extra }); return selected(); };
        expect(press("a")).toBe("share-tab");
        expect(press("ArrowRight", { ctrlKey: true })).toBe("share-tab");
        expect(press("ArrowRight")).toBe("customize-tab");
        expect(press("ArrowLeft")).toBe("share-tab");
        expect(press("End")).toBe("customize-tab");
        expect(press("Home")).toBe("share-tab");
    });
});

describe("VideoGallery", () => {
    it.each(LANGUAGES)("has a caption and an empty state for every relationship in %s", (language) => {
        const texts = ([...RELATIONSHIPS, undefined] as const).map((relationship) => {
            setConfig({ language, relationship, videos: undefined, favoriteColor: "" } as never);
            const { container, unmount } = render(<VideoGallery />);
            const text = container.textContent!;
            unmount();
            expect(text).toMatch(SCRIPT[language]);
            return text;
        });
        expect(new Set(texts).size).toBeGreaterThanOrEqual(3);
        expect(texts.at(-1)).toBe(texts[RELATIONSHIPS.indexOf("partner" as never)]);
    });

    it.each(LANGUAGES)("says so in %s when a video cannot be played on a phone", (language) => {
        window.innerWidth = 400;
        setConfig({ language, relationship: "friend", videos: ["https://films.test/a.mp4"] });
        const { container } = render(<VideoGallery captionTracks={{ "https://films.test/a.mp4": { src: "https://[", srcLang: "en", label: "English" } as never }} crossOrigin="anonymous" />);
        const video = container.querySelector("video")!;
        expect(video).not.toHaveAttribute("crossorigin");
        fireEvent.error(video);
        expect(screen.getByRole("status").textContent).toMatch(SCRIPT[language]);
    });
});

describe("WishDeck", () => {
    const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
    const drag = (offset: number, velocity = 0) => act(() => { card.x!.set(offset); card.end!(null, { offset: { x: offset }, velocity: { x: velocity } }); });
    const progress = (container: HTMLElement) => container.textContent!.match(/(\d+) \/ (\d+)/)!.slice(1).map(Number);

    it("skips to the left, picks to the right and ignores small drags", () => {
        setConfig({ language: "en", name: "Aria", relationship: "partner", favoriteColor: "" });
        const { container } = render(<WishDeck />);
        drag(60);
        advance(400);
        expect(progress(container)[0]).toBe(1);
        drag(-200);
        advance(400);
        expect(progress(container)[0]).toBe(2);
        drag(-20, -900);
        advance(400);
        expect(progress(container)[0]).toBe(3);
        drag(200);
        expect(screen.getByRole("button", { name: /Use This Wish/ })).toBeInTheDocument();
        click(/Back to deck/);
        expect(progress(container)[0]).toBe(3);
        click("Select this wish");
        click(/Customize It/);
        click(/Back/);
        expect(screen.getByRole("button", { name: /Use This Wish/ })).toBeInTheDocument();
    });

    it.each(LANGUAGES)("sends a wish of your own from the last card in %s", (language) => {
        setConfig({ language, name: "Aria", relationship: "friend" });
        const { container } = render(<WishDeck />);
        const [, total] = progress(container);
        for (let i = 1; i < total; i++) { click("Skip this wish"); advance(400); }
        expect(screen.getByRole("button", { name: "Skip this wish" })).toBeDisabled();
        click("Select this wish");
        click(/Back/);
        click("Select this wish");
        advance(200);
        const field = screen.getByRole("textbox");
        expect(field).toHaveFocus();
        expect(field.getAttribute("aria-label")).toMatch(SCRIPT[language]);
        expect(screen.getByRole("button", { name: /Send to the World/ })).toBeDisabled();
        fireEvent.change(field, { target: { value: "Be happy" } });
        click(/Send to the World/);
        expect(container).toHaveTextContent("Be happy");
        advance(2_300);
        expect(container.querySelector("h3")!.textContent).toMatch(SCRIPT[language]);
        click(/Browse Again/);
        expect(progress(container)[0]).toBe(1);
    });

    it("writes only while the card is on screen", () => {
        vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 Chrome/140");
        const showOnScreen = stubObserver();
        setConfig({ language: "en", name: "Aria", relationship: "partner" });
        const { container } = render(<WishDeck />);
        const written = () => container.querySelector('[aria-hidden="true"] p')!.textContent!.replace("✒️", "").length;
        advance(1_000);
        expect(written()).toBe(0);
        showOnScreen(true);
        advance(600, 28);
        const partly = written();
        expect(partly).toBeGreaterThan(0);
        showOnScreen(false);
        advance(1_000);
        expect(written()).toBe(partly);
        showOnScreen(true);
        advance(20_000);
        expect(written()).toBeGreaterThan(partly);
        expect(container).not.toHaveTextContent("✒️");
    });
});
