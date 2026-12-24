import { describe, it, expect, beforeEach } from "vitest";
import React from "react";
import { render, act } from "@testing-library/react";
import fs from "fs";
import path from "path";
import { useBirthdayStore, type BirthdayConfig } from "@/features/core/store/useBirthdayStore";
import { useDynamicTheme } from "@/features/core/theme/useDynamicTheme";

const ThemeHarness = () => {
    useDynamicTheme();
    return <div data-testid="theme-harness" />;
};

const setThemeConfig = (overrides: Partial<BirthdayConfig>) => {
    useBirthdayStore.setState({
        config: {
            ...useBirthdayStore.getState().config,
            ...overrides,
        },
    });
};

describe("useDynamicTheme: Tailwind --primary sync and inline style preservation (#113)", () => {
    beforeEach(() => {
        document.documentElement.removeAttribute("style");
        setThemeConfig({
            favoriteColor: "#ff3366",
            relationship: "friend",
            gender: "female",
        });
    });

    it("keeps Tailwind --primary in sync with --color-primary for custom favorite colors", () => {
        setThemeConfig({ favoriteColor: "#3366cc" });
        const { rerender } = render(<ThemeHarness />);
        const root = document.documentElement;

        const primary = root.style.getPropertyValue("--primary").trim();
        const colorPrimary = root.style.getPropertyValue("--color-primary").trim();

        const channels = primary.match(/^(\d+(?:\.\d+)?)\s+([\d.]+)%\s+([\d.]+)%$/);
        expect(channels).not.toBeNull();
        const [, h, s, l] = channels!;

        expect(colorPrimary).toBe(`hsl(${h}, ${s}%, ${l}%)`);
        expect(primary).toBe("220 60% 50%");
        expect(root.style.getPropertyValue("--primary-foreground")).toMatch(/^0 0% (?:0%|100%)$/);

        // Changing the configured color must resync --primary, not leave it stale.
        act(() => {
            setThemeConfig({ favoriteColor: "#00ff00" });
        });
        rerender(<ThemeHarness />);
        expect(root.style.getPropertyValue("--primary").trim()).toBe("120 100% 50%");
        expect(root.style.getPropertyValue("--color-primary").trim()).toBe("hsl(120, 100%, 50%)");
    });

    it("preserves unrelated inline styles on <html> instead of overwriting cssText", () => {
        const root = document.documentElement;
        root.style.setProperty("--pre-existing-token", "keep-me");
        root.style.setProperty("background-color", "rgb(1, 2, 3)");

        render(<ThemeHarness />);

        expect(root.style.getPropertyValue("--pre-existing-token")).toBe("keep-me");
        expect(root.style.backgroundColor).toBe("rgb(1, 2, 3)");
        // Theme variables are still applied on top of the existing inline styles.
        expect(root.style.getPropertyValue("--primary")).toMatch(/^\d+(?:\.\d+)?\s+[\d.]+%\s+[\d.]+%$/);
        expect(root.style.getPropertyValue("--color-primary")).toMatch(/^hsl\(\d+,\s*[\d.]+%,\s*[\d.]+%\)$/);
    });

    it("clamps derived lightness values to 0..100% for edge colors", () => {
        setThemeConfig({ favoriteColor: "#ffffff", gender: "female" });
        render(<ThemeHarness />);
        const root = document.documentElement;

        expect(root.style.getPropertyValue("--primary")).toMatch(/^\d+(?:\.\d+)?\s+[\d.]+%\s+100%$/);
        expect(root.style.getPropertyValue("--color-primary")).toBe("hsl(0, 0%, 100%)");

        const accentSoft = root.style.getPropertyValue("--color-accent-soft");
        expect(accentSoft).not.toContain("NaN");
        expect(accentSoft).not.toMatch(/\b1[1-9]\d(?:\.\d+)?%/);
        const accentChannels = accentSoft.match(/^hsl\(\d+,\s*[\d.]+%,\s*([\d.]+)%\)$/);
        expect(accentChannels).not.toBeNull();
        expect(Number(accentChannels![1])).toBeLessThanOrEqual(100);
        expect(Number(accentChannels![1])).toBeGreaterThanOrEqual(0);

        // Verify derived primary low/glow tokens are clamped too.
        const low = root.style.getPropertyValue("--color-primary-low");
        const lowLightness = low.match(/^hsl\(\d+,\s*[\d.]+%,\s*([\d.]+)%\)$/);
        expect(lowLightness).not.toBeNull();
        expect(Number(lowLightness![1])).toBeLessThanOrEqual(100);
        expect(Number(lowLightness![1])).toBeGreaterThanOrEqual(0);
    });

    it("clears gender-specific --color-accent-soft when gender no longer provides it", () => {
        setThemeConfig({ gender: "female" });
        const { rerender } = render(<ThemeHarness />);
        const root = document.documentElement;
        expect(root.style.getPropertyValue("--color-accent-soft")).toBeTruthy();

        act(() => {
            setThemeConfig({ gender: "other" });
        });
        rerender(<ThemeHarness />);
        expect(root.style.getPropertyValue("--color-accent-soft")).toBe("");
    });
});

describe("theme CSS integration (index.css)", () => {
    const indexCss = fs.readFileSync(path.resolve(__dirname, "../index.css"), "utf-8");

    it("uses --font-body for body typography", () => {
        const bodyRule = indexCss.match(/\bbody\s*\{[^}]*\}/)?.[0] ?? "";
        expect(bodyRule).toContain("font-family: var(--font-body");
    });

    it("includes the standard background-clip property for gradient text utilities", () => {
        const romanticBlock = indexCss.match(/\.text-gradient-romantic\s*\{[^}]*\}/)?.[0] ?? "";
        expect(romanticBlock).toContain("-webkit-background-clip: text");
        expect(romanticBlock).toMatch(/(?<!-webkit-)background-clip:\s*text/);
    });

    it("does not duplicate the 100% keyframe stop in screen-shake", () => {
        const keyframesBlock = indexCss.match(/@keyframes screen-shake\s*\{[\s\S]*?\n\}/)?.[0] ?? "";
        expect(keyframesBlock).toBeTruthy();
        const hundredPercentStops = keyframesBlock.match(/(?:^|[\s,{])100%(?=[\s,{])/g) ?? [];
        expect(hundredPercentStops).toHaveLength(1);
    });

    it("does not hardcode a dark mobile glass background that overrides dynamic themes", () => {
        expect(indexCss).not.toContain("rgba(30, 8, 25, 0.88)");
    });
});
