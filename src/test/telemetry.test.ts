import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  detectPlatform,
  isLocalHostname,
  parseYesNoFlag,
  reportUsageStats,
} from "../utils/telemetry";

describe("telemetry utilities", () => {
  const originalLocation = window.location;
  const originalDnt = navigator.doNotTrack;

  beforeEach(() => {
    window.sessionStorage.clear();
    Object.defineProperty(navigator, "doNotTrack", {
      value: "0",
      configurable: true,
    });
    Object.defineProperty(window, "location", {
      value: {
        ...originalLocation,
        hostname: "varunhappybirthday.vercel.app",
        origin: "https://varunhappybirthday.vercel.app",
      },
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      value: originalLocation,
      configurable: true,
    });
    Object.defineProperty(navigator, "doNotTrack", {
      value: originalDnt,
      configurable: true,
    });
    vi.restoreAllMocks();
  });

  it("parses simple yes/no and boolean-like env flags", () => {
    expect(parseYesNoFlag("yes")).toBe(true);
    expect(parseYesNoFlag("YES")).toBe(true);
    expect(parseYesNoFlag("true")).toBe(true);
    expect(parseYesNoFlag("1")).toBe(true);
    expect(parseYesNoFlag("on")).toBe(true);
    expect(parseYesNoFlag("no")).toBe(false);
    expect(parseYesNoFlag("NO")).toBe(false);
    expect(parseYesNoFlag("false")).toBe(false);
    expect(parseYesNoFlag("0")).toBe(false);
    expect(parseYesNoFlag("off")).toBe(false);
    expect(parseYesNoFlag("", true)).toBe(true);
    expect(parseYesNoFlag(undefined, true)).toBe(true);
  });

  it("detects local hostnames and hosting platforms accurately", () => {
    expect(isLocalHostname("localhost")).toBe(true);
    expect(isLocalHostname("127.0.0.1")).toBe(true);
    expect(isLocalHostname("demo.local")).toBe(true);
    expect(isLocalHostname("birthday-bloom.naborajs.me")).toBe(false);

    expect(detectPlatform("vercel", "custom.com")).toBe("vercel");
    expect(detectPlatform("", "rahul.vercel.app")).toBe("vercel");
    expect(detectPlatform("", "rahul.netlify.app")).toBe("netlify");
    expect(detectPlatform("", "rahul.pages.dev")).toBe("cloudflare");
    expect(detectPlatform("", "happybday.example")).toBe("web");
  });

  it("makes zero requests when both flags are set to no", async () => {
    const mockFetch = vi.fn();
    const ok = await reportUsageStats({
      isDev: false,
      reportSite: "no",
      reportVisitors: "no",
      buildSiteHash: "a".repeat(64),
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    expect(ok).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("skips dev mode, localhost, and Do Not Track", async () => {
    const mockFetch = vi.fn();

    expect(
      await reportUsageStats({
        isDev: true,
        buildSiteHash: "a".repeat(64),
        fetchImpl: mockFetch as unknown as typeof fetch,
      })
    ).toBe(false);

    Object.defineProperty(window, "location", {
      value: {
        ...originalLocation,
        hostname: "localhost",
        origin: "http://localhost:5173",
      },
      configurable: true,
    });
    expect(
      await reportUsageStats({
        isDev: false,
        buildSiteHash: "a".repeat(64),
        fetchImpl: mockFetch as unknown as typeof fetch,
      })
    ).toBe(false);

    Object.defineProperty(window, "location", {
      value: {
        ...originalLocation,
        hostname: "happybday.example",
        origin: "https://happybday.example",
      },
      configurable: true,
    });
    Object.defineProperty(navigator, "doNotTrack", {
      value: "1",
      configurable: true,
    });
    expect(
      await reportUsageStats({
        isDev: false,
        buildSiteHash: "a".repeat(64),
        fetchImpl: mockFetch as unknown as typeof fetch,
      })
    ).toBe(false);

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("sends anonymous SHA-256 payload once per session with custom-domain build hash", async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true });
    const buildHash = "b".repeat(64);

    const first = await reportUsageStats({
      isDev: false,
      reportSite: "yes",
      reportVisitors: "no",
      buildSiteHash: buildHash,
      buildPlatform: "vercel",
      appVersion: "3.6.0",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    const second = await reportUsageStats({
      isDev: false,
      reportSite: "yes",
      reportVisitors: "yes",
      buildSiteHash: buildHash,
      buildPlatform: "vercel",
      appVersion: "3.6.0",
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [, reqInit] = mockFetch.mock.calls[0];
    const body = JSON.parse(reqInit.body as string);
    expect(body).toEqual({
      hash: buildHash,
      version: "3.6.0",
      platform: "vercel",
      recordSite: true,
      recordVisit: false,
    });
  });

  it("swallows network errors silently", async () => {
    const mockFetch = vi.fn().mockRejectedValue(new Error("blocked"));
    const ok = await reportUsageStats({
      isDev: false,
      reportSite: "yes",
      reportVisitors: "yes",
      buildSiteHash: "c".repeat(64),
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    expect(ok).toBe(false);
  });
});
