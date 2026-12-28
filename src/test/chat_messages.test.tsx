import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeChatScene } from "@/components/birthday/FakeChatScene";
import { LANGUAGES, SCRIPT, setConfig } from "./helpers";

vi.mock("framer-motion", async (original) => ({
    ...(await original<typeof import("framer-motion")>()),
    AnimatePresence: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

beforeEach(() => { vi.useFakeTimers(); navigator.vibrate = vi.fn(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); Reflect.deleteProperty(navigator, "vibrate"); });

const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const PEOPLE = ["partner", "friend", "brother", "sister", "father", "mother", "mentor", "family"] as const;

describe("FakeChatScene messages", () => {
    it.each(LANGUAGES.flatMap((language) => PEOPLE.map((relationship) => [language, relationship] as const)))("writes in %s to a %s", async (language, relationship) => {
        setConfig({ language, relationship, name: "", gender: relationship === "father" ? "male" : "female", photos: [], favoriteColor: "" });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        await wait(14_000);
        const sent = Array.from(container.querySelectorAll("*")).find((element) => element.children.length === 0 && /birthday-?bloom[\w.-]*\./i.test(element.textContent!));
        expect(sent?.textContent).toMatch(SCRIPT[language]);
        const message = sent!.closest("button")!;
        fireEvent.click(message);
        expect(message).toHaveAttribute("aria-pressed", "true");
    });

    it.each(LANGUAGES.flatMap((language) => (["male", "female"] as const).map((gender) => [language, gender] as const)))("ends in %s with a line for a %s partner", async (language, gender) => {
        setConfig({ language, relationship: "partner", gender, name: "Aria" });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        await wait(14_000);
        const lines = { en: ["King", "Queen"], fr: ["un prince", "une princesse"], bn: ["রাজপুত্রের", "রাজকন্যার"], hi: ["मेरे राजा", "मेरी रानी"] };
        expect(container).toHaveTextContent(lines[language][gender === "male" ? 0 : 1]);
    });

    it("works on phones that cannot vibrate", async () => {
        Reflect.deleteProperty(navigator, "vibrate");
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        await wait(14_000);
        expect(container).toHaveTextContent("Enter Celebration");
    });

    it("keeps the newest message in view and can be finished early", async () => {
        const scrollTo = vi.fn();
        Element.prototype.scrollTo = scrollTo;
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const onComplete = vi.fn();
        render(<FakeChatScene onComplete={onComplete} />);
        await wait(14_000);
        expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
        const enter = screen.getByRole("button", { name: /Enter Celebration/ });
        fireEvent.click(enter);
        fireEvent.click(enter);
        await wait(10_000);
        expect(onComplete).toHaveBeenCalledTimes(1);
        Reflect.deleteProperty(Element.prototype, "scrollTo");
    });

    it("types a host name with unusual characters", async () => {
        vi.stubGlobal("location", { hostname: "my_party.test", host: "my_party.test" });
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        await wait(14_000);
        expect(container).toHaveTextContent("Open your surprise: my_party.test");
        vi.unstubAllGlobals();
    });

    it("logs the problem when the phone cannot vibrate", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        navigator.vibrate = () => { throw new Error("no motor"); };
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        render(<FakeChatScene onComplete={vi.fn()} />);
        await wait(1_000);
        expect(log).toHaveBeenCalledWith("FakeChatScene sequence failed:", expect.any(Error));
    });

    it("ends by itself, once", async () => {
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const onComplete = vi.fn();
        render(<FakeChatScene onComplete={onComplete} />);
        await wait(30_000);
        expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it.each([300, 1_520, 2_500, 3_700, 4_300, 5_000])("stops typing when it is closed after %i ms", async (ms) => {
        setConfig({ language: "en", relationship: "friend", name: "Aria" });
        const onComplete = vi.fn();
        const { unmount } = render(<FakeChatScene onComplete={onComplete} />);
        await wait(ms);
        unmount();
        await wait(30_000);
        expect(onComplete).not.toHaveBeenCalled();
    });

    it("tries a Drive photo's thumbnail before it shows an emoji", () => {
        setConfig({ language: "en", relationship: "friend", name: "Aria", photos: ["https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view"] });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        const photo = container.querySelector<HTMLImageElement>('img[alt="Aria"]')!;
        const first = photo.src;
        fireEvent.error(photo);
        expect(photo.src).not.toBe(first);
        fireEvent.error(photo);
        expect(container.querySelector('img[alt="Aria"]')).toBeNull();
    });

    it.each(["backspace", "123", "space", "send"])("presses the %s key", (key) => {
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        const pressed = () => container.querySelector(`[data-key="${key}"]`)!;
        expect(pressed()).toHaveAttribute("data-active", "false");
        fireEvent.click(pressed());
        expect(pressed()).toHaveAttribute("data-active", "true");
    });

    it("lets go of the pressed key when Shift is tapped", () => {
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        const press = (key: string) => fireEvent.click(container.querySelector(`[data-key="${key}"]`)!);
        press("space");
        press("shift");
        expect(container.querySelector('[data-key="space"]')).toHaveAttribute("data-active", "false");
    });

    it("sends with the round button", () => {
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const { container } = render(<FakeChatScene onComplete={vi.fn()} />);
        fireEvent.click(screen.getByRole("button", { name: "Send message" }));
        expect(container.querySelector('[data-key="send"]')).toHaveAttribute("data-active", "true");
    });

    it("presses the emoji key and lets go of it", async () => {
        setConfig({ language: "en", relationship: "partner", name: "Aria" });
        const { unmount } = render(<FakeChatScene onComplete={vi.fn()} />);
        const key = () => screen.getByLabelText("Emoji key");
        fireEvent.click(key());
        fireEvent.click(key());
        expect(key()).toHaveAttribute("data-active", "true");
        await wait(150);
        expect(key()).toHaveAttribute("data-active", "false");
        fireEvent.click(key());
        unmount();
    });
});
