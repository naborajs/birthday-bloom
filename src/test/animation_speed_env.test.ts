import { afterEach, describe, expect, it, vi } from "vitest";

const loadStore = async (speed: string) => {
  vi.resetModules();
  vi.stubEnv("VITE_ANIMATION_SPEED", speed);
  const { useBirthdayStore } = await import("@/features/core/store/useBirthdayStore");
  return useBirthdayStore;
};

describe("VITE_ANIMATION_SPEED", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each([
    ["fast", "fast"],
    [" Slow ", "slow"],
    ["MODERATE", "moderate"],
  ])("reads %j as %s", async (raw, expected) => {
    const store = await loadStore(raw);
    expect(store.getState().config.animationSpeed).toBe(expected);
    expect(store.getState().getAnimationPacing()).toBe(expected);
  });

  it.each(["", "turbo"])("leaves the speed unset for %j so the relationship decides the pacing", async (raw) => {
    const store = await loadStore(raw);
    expect(store.getState().config.animationSpeed).toBeUndefined();
    store.setState((s) => ({ config: { ...s.config, relationship: "partner" } }));
    expect(store.getState().getAnimationPacing()).toBe("slow");
  });
});
