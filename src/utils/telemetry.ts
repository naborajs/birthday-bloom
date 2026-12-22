/**
 * Privacy-first anonymous usage telemetry for Birthday Bloom.
 *
 * Counts ONLY:
 *   1. Unique hosted websites (`VITE_REPORT_SITE=yes|no`)
 *   2. Total anonymous browser sessions (`VITE_REPORT_VISITORS=yes|no`)
 *
 * NEVER sends raw URLs, domains, recipient names, query params (?password=),
 * cookies, or personal data. Only a one-way 64-char SHA-256 hash + app version.
 */

export const TELEMETRY_ENDPOINT =
  "https://api.naborajs.me/functions/v1/birthday-bloom-ping";

const SESSION_KEY = "bb_stats_pinged_v1";
const FALSE_VALUES = new Set(["no", "false", "0", "off"]);

export type TelemetryPlatform = "vercel" | "netlify" | "cloudflare" | "web";

export interface TelemetryPayload {
  hash: string;
  version: string;
  platform: TelemetryPlatform;
  recordSite: boolean;
  recordVisit: boolean;
}

/**
 * Parses a simple yes/no (or true/false, 1/0, on/off) env flag.
 * Defaults to `true` when unset or empty.
 */
export function parseYesNoFlag(raw: unknown, defaultValue = true): boolean {
  if (typeof raw !== "string") return defaultValue;
  const normalized = raw.trim().toLowerCase();
  if (!normalized) return defaultValue;
  if (FALSE_VALUES.has(normalized)) return false;
  if (
    normalized === "yes" ||
    normalized === "true" ||
    normalized === "1" ||
    normalized === "on"
  ) {
    return true;
  }
  return defaultValue;
}

export function isLocalHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase();
  return (
    !h ||
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "::1" ||
    h === "[::1]" ||
    h.endsWith(".local")
  );
}

export function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const navDnt = navigator.doNotTrack;
  const winDnt =
    typeof window !== "undefined"
      ? (window as unknown as { doNotTrack?: string }).doNotTrack
      : undefined;
  return navDnt === "1" || navDnt === "yes" || winDnt === "1";
}

export function detectPlatform(
  buildPlatform: string | undefined,
  hostname: string
): TelemetryPlatform {
  if (
    buildPlatform === "vercel" ||
    buildPlatform === "netlify" ||
    buildPlatform === "cloudflare"
  ) {
    return buildPlatform;
  }
  const h = hostname.toLowerCase();
  if (h.endsWith(".vercel.app")) return "vercel";
  if (h.endsWith(".netlify.app")) return "netlify";
  if (h.endsWith(".pages.dev") || h.endsWith(".workers.dev")) {
    return "cloudflare";
  }
  return "web";
}

export async function sha256Hex(value: string): Promise<string | null> {
  try {
    if (typeof crypto === "undefined" || !crypto.subtle) return null;
    const encoded = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return null;
  }
}

export interface ReportUsageOptions {
  reportSite?: unknown;
  reportVisitors?: unknown;
  isDev?: boolean;
  buildSiteHash?: string;
  buildPlatform?: string;
  appVersion?: string;
  endpoint?: string;
  fetchImpl?: typeof fetch;
}

export async function reportUsageStats(
  options: ReportUsageOptions = {}
): Promise<boolean> {
  try {
    if (typeof window === "undefined") return false;

    const isDev = options.isDev ?? Boolean(import.meta.env?.DEV);
    if (isDev) return false;

    if (isLocalHostname(window.location.hostname)) return false;
    if (isDoNotTrackEnabled()) return false;

    const recordSite = parseYesNoFlag(
      options.reportSite ?? import.meta.env?.VITE_REPORT_SITE,
      true
    );
    const recordVisit = parseYesNoFlag(
      options.reportVisitors ?? import.meta.env?.VITE_REPORT_VISITORS,
      true
    );

    // Zero network requests if user set both to "no"
    if (!recordSite && !recordVisit) return false;

    // Dedupe once per browser session so page refreshes do not inflate visits
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") {
        return false;
      }
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // sessionStorage can throw in restricted iframes/privacy modes
    }

    const buildHash =
      options.buildSiteHash ??
      (typeof __BB_SITE_HASH__ !== "undefined" ? __BB_SITE_HASH__ : "");
    const hash =
      typeof buildHash === "string" && /^[a-f0-9]{64}$/.test(buildHash)
        ? buildHash
        : await sha256Hex(`birthday-bloom:${window.location.origin}`);

    if (!hash) return false;

    const buildPlatform =
      options.buildPlatform ??
      (typeof __BB_PLATFORM__ !== "undefined" ? __BB_PLATFORM__ : "");
    const version =
      options.appVersion ??
      (typeof __BB_APP_VERSION__ !== "undefined" ? __BB_APP_VERSION__ : "unknown");

    const payload: TelemetryPayload = {
      hash,
      version,
      platform: detectPlatform(buildPlatform, window.location.hostname),
      recordSite,
      recordVisit,
    };

    const fetchFn = options.fetchImpl ?? fetch;
    const response = await fetchFn(options.endpoint ?? TELEMETRY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      mode: "cors",
      credentials: "omit",
    });

    return response.ok;
  } catch {
    // Never disrupt the birthday experience if blocked by adblockers or offline
    return false;
  }
}
