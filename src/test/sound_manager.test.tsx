import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeAudio {
    static all: FakeAudio[] = [];
    static blocked = false;
    volume = 1;
    loop = false;
    preload = "";
    currentTime = 5;
    pause = vi.fn();
    play = vi.fn(() => (FakeAudio.blocked ? Promise.reject(new Error("blocked")) : Promise.resolve()));
    constructor(public src: string) { FakeAudio.all.push(this); }
}

// The manager is shared by the whole app, so each test loads a new one
const load = async () => {
    vi.resetModules();
    const { useSoundManager } = await import("@/components/birthday/SoundManager");
    return renderHook(() => useSoundManager()).result.current;
};

beforeEach(() => {
    FakeAudio.all = [];
    FakeAudio.blocked = false;
    vi.stubGlobal("Audio", FakeAudio);
    vi.useFakeTimers();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.doUnmock("@/config/birthday"); });

describe("useSoundManager", () => {
    it("starts looping music once", async () => {
        const sound = await load();
        sound.startMusic();
        sound.startMusic();
        expect(FakeAudio.all).toHaveLength(1);
        expect(FakeAudio.all[0]).toMatchObject({ loop: true, volume: 0.25 });
    });

    it("waits for a tap when the browser blocks the music", async () => {
        FakeAudio.blocked = true;
        const sound = await load();
        sound.startMusic();
        await vi.advanceTimersByTimeAsync(0);
        const [music] = FakeAudio.all;
        document.dispatchEvent(new Event("click"));
        await vi.advanceTimersByTimeAsync(0);
        document.dispatchEvent(new Event("click"));
        expect(music.play).toHaveBeenCalledTimes(2);
    });

    it("plays an effect again before its file has loaded", async () => {
        const sound = await load();
        for (let i = 0; i < 20; i++) sound.playPop();
        const created = FakeAudio.all.length;
        for (const audio of FakeAudio.all) Object.defineProperty(audio, "currentTime", { set() { throw new Error("not loaded"); } });
        const plays = () => FakeAudio.all.reduce((sum, audio) => sum + audio.play.mock.calls.length, 0);
        const before = plays();
        sound.playPop();
        expect(FakeAudio.all).toHaveLength(created);
        expect(plays()).toBe(before + 1);
    });

    it("fades the music out and pauses it, even when asked twice", async () => {
        const sound = await load();
        sound.fadeOut();
        sound.startMusic();
        const [music] = FakeAudio.all;
        sound.fadeOut();
        vi.advanceTimersByTime(500);
        sound.fadeOut(1_000);
        vi.advanceTimersByTime(500);
        expect(music.volume).toBeLessThan(0.25);
        expect(music.pause).not.toHaveBeenCalled();
        vi.advanceTimersByTime(600);
        expect(music.volume).toBeCloseTo(0);
        expect(music.pause).toHaveBeenCalledTimes(1);
    });

    it("mutes music and effects", async () => {
        const sound = await load();
        sound.setMuted(true);
        sound.playPop();
        expect(FakeAudio.all).toHaveLength(0);
        sound.startMusic();
        expect(FakeAudio.all[0].volume).toBe(0);
        sound.setMuted(false);
        expect(FakeAudio.all[0].volume).toBe(0.25);
        sound.setMuted(true);
        expect(FakeAudio.all[0].volume).toBe(0);
        sound.setBgVolume(0.7);
        expect(FakeAudio.all[0].volume).toBe(0.7);
        sound.playBoom();
        expect(FakeAudio.all).toHaveLength(2);
    });

    it("reuses three players per effect and restarts them", async () => {
        const sound = await load();
        sound.setBgVolume(0.5);
        for (let i = 0; i < 5; i++) sound.playPop();
        expect(FakeAudio.all).toHaveLength(3);
        expect(FakeAudio.all[0].currentTime).toBe(0);
        expect(FakeAudio.all[2].currentTime).toBe(5);
        sound.playReveal();
        sound.playWhoosh();
        expect(FakeAudio.all).toHaveLength(5);
    });

    it("keeps typing sounds apart", async () => {
        const sound = await load();
        vi.advanceTimersByTime(100);
        sound.playType();
        sound.playType();
        expect(FakeAudio.all).toHaveLength(1);
        vi.advanceTimersByTime(50);
        sound.playType();
        expect(FakeAudio.all).toHaveLength(2);
    });

    it("survives browsers without working audio", async () => {
        const debug = vi.spyOn(console, "debug").mockImplementation(() => {});
        const sound = await load();
        vi.stubGlobal("Audio", class { constructor() { throw new Error("no audio"); } });
        expect(() => { sound.startMusic(); sound.playPop(); }).not.toThrow();
        expect(debug).toHaveBeenCalledTimes(2);
    });
});
