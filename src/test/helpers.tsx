import { act } from "@testing-library/react";
import { vi } from "vitest";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";

export const initialConfig = useBirthdayStore.getState().config;
export type Config = typeof initialConfig;

export const LANGUAGES = ["en", "fr", "bn", "hi"] as const;
export const RELATIONSHIPS = ["partner", "friend", "family"] as const;
export const GENDERS = ["male", "female", "other"] as const;
/** Text that only appears when the language is really used. */
export const SCRIPT = { en: /[a-z]{3}/i, fr: /[a-zàâéèêëîïôùûç]{3}/i, bn: /[\u0980-\u09FF]/, hi: /[\u0900-\u097F]/ };

export const setConfig = (config: Partial<Config>) =>
    act(() => useBirthdayStore.setState({ config: { ...initialConfig, ...config } }));

/** Runs fake time in small steps so timers started by a state change also run. */
export const advance = (ms: number, step = 200) => {
    for (let left = ms; left > 0; left -= step) act(() => { vi.advanceTimersByTime(Math.min(step, left)); });
};

export const stubObserver = () => {
    const observers: Array<(entries: Array<{ isIntersecting: boolean }>) => void> = [];
    window.IntersectionObserver = vi.fn().mockImplementation((callback) => {
        observers.push(callback);
        return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
    });
    return (isIntersecting: boolean) => act(() => observers.forEach((notify) => notify([{ isIntersecting }])));
};

export const stubMatchMedia = (matches: (query: string) => boolean) =>
    vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
        matches: matches(query), media: query, onchange: null,
        addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    }));

/** A 2D context that records what is drawn. */
export const stubCanvas = () => {
    const gradient = { addColorStop: vi.fn() };
    const ctx: Record<string, unknown> = {};
    for (const method of ["clearRect", "fillRect", "beginPath", "closePath", "arc", "ellipse", "moveTo", "lineTo", "bezierCurveTo",
        "quadraticCurveTo", "fill", "stroke", "save", "restore", "translate", "rotate", "scale", "setTransform", "fillText", "drawImage"]) ctx[method] = vi.fn();
    ctx.createRadialGradient = vi.fn(() => gradient);
    ctx.createLinearGradient = vi.fn(() => gradient);
    ctx.measureText = vi.fn(() => ({ width: 10 }));
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as null);
    return { ctx: ctx as Record<string, ReturnType<typeof vi.fn>>, getContext };
};
