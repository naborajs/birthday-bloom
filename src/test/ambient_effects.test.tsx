import { act, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CutSparks, MagicDust, PastryCrumbs } from "@/components/birthday/CakeVisuals";
import { FireflyEffect } from "@/components/birthday/FireflyEffect";
import { FloatingElements } from "@/components/birthday/FloatingElements";
import { ShootingStars } from "@/components/birthday/ShootingStars";
import { SparkleRain } from "@/components/birthday/SparkleRain";
import { getTemplateEmojiKit } from "@/config/emojiKits";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";
import { useIsMobile } from "@/hooks/use-mobile";
import { RELATIONSHIPS, setConfig, stubMatchMedia } from "./helpers";

beforeEach(() => { window.scrollTo = vi.fn(); });
afterEach(() => { window.innerWidth = 1024; vi.restoreAllMocks(); });

describe("ambient effects", () => {
    it.each([
        ["SparkleRain", <SparkleRain />, <SparkleRain intensity={4} />, 20],
        ["FireflyEffect", <FireflyEffect />, <FireflyEffect intensity={4} />, 15],
        ["ShootingStars", <ShootingStars />, <ShootingStars count={4} />, 10],
    ])("%s draws the requested number of particles and skips glows on phones", (_name, standard, small, amount) => {
        const desktop = render(standard);
        expect(desktop.container.firstElementChild!.children).toHaveLength(amount);
        expect(desktop.container.innerHTML).toContain("box-shadow");
        desktop.unmount();
        window.innerWidth = 400;
        const phone = render(small);
        expect(phone.container.firstElementChild!.children).toHaveLength(4);
        expect(phone.container.innerHTML).not.toContain("box-shadow");
    });

    it.each(RELATIONSHIPS)("floats emojis from the %s theme", (relationship) => {
        setConfig({ relationship, favoriteColor: "" });
        const kit = getTemplateEmojiKit(useBirthdayStore.getState().config).floating;
        const { container } = render(<FloatingElements />);
        const emojis = Array.from(container.querySelectorAll(".will-change-transform"), (el) => el.textContent!);
        expect(emojis).toHaveLength(relationship === "partner" ? 16 : 12);
        expect(emojis.every((emoji) => kit.includes(emoji))).toBe(true);
        expect(container.querySelectorAll("svg")).toHaveLength(relationship === "partner" ? 6 : 0);
    });

    it("shows fewer floating emojis on phones", () => {
        window.innerWidth = 400;
        setConfig({ relationship: "partner" });
        const { container } = render(<FloatingElements />);
        expect(container.querySelectorAll(".will-change-transform")).toHaveLength(6);
        expect(container.querySelectorAll("svg")).toHaveLength(0);
    });

    it("colors cake sparks and crumbs", () => {
        const { container } = render(<><CutSparks count={2} color="120" /><CutSparks count={2} color="#ff0000" /><PastryCrumbs /><MagicDust count={3} /></>);
        const [named, hex, crumbs, dust] = Array.from(container.children);
        // A bare hue is turned into a real color
        expect((named.children[0] as HTMLElement).style.background).toMatch(/^rgb/);
        expect((hex.children[0] as HTMLElement).style.background).toBe("rgb(255, 0, 0)");
        expect(crumbs.children).toHaveLength(24);
        expect(dust.children).toHaveLength(3);
    });
});

describe("useIsMobile", () => {
    it("follows the window size", () => {
        let onChange = () => {};
        const removed = vi.fn();
        stubMatchMedia(() => false).mockReturnValue({
            addEventListener: (_event: string, listener: () => void) => { onChange = listener; },
            removeEventListener: removed,
        } as unknown as MediaQueryList);
        const { result, unmount } = renderHook(() => useIsMobile());
        expect(result.current).toBe(false);
        window.innerWidth = 400;
        act(() => onChange());
        expect(result.current).toBe(true);
        unmount();
        expect(removed).toHaveBeenCalledWith("change", onChange);
    });
});
