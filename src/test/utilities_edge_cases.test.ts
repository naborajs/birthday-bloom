import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BENGALI_EMOTIONAL_LETTERS } from "@/config/bengaliTemplates";
import { FRENCH_EMOTIONAL_LETTERS } from "@/config/frenchTemplates";
import { HINDI_EMOTIONAL_LETTERS } from "@/config/hindiTemplates";
import { EMOTIONAL_LETTERS } from "@/config/templates";
import { getRelationshipEmojiKit, getTemplateEmojiKit, normalizeToEmoji, pickTemplateEmoji } from "@/config/emojiKits";
import { createFamilyMemberProfile, getAllFamilyTemplateDefinitions, getFamilyTemplateDefinition, migrateLegacyFamilyMember, validateFamilyMemberProfile } from "@/features/core/models/familyTemplates";
import { useDynamicSEO } from "@/features/core/seo/useDynamicSEO";
import { normalizeGender, normalizeRelationship } from "@/features/core/store/relationshipUtils";
import { parseBirthdayUrlParams } from "@/features/core/store/urlParams";
import { calculateAge, formatBirthdayDisplay, getDaysUntilBirthday, parseRawBirthdayDate } from "@/utils/dateUtils";
import { getVideoEmbedUrl, isDirectVideoFile, isRealImageUrl, isValidVideoUrl, normalizeImageUrl } from "@/utils/mediaUtils";
import { validateCelebrationPassword } from "@/utils/password";
import { isDoNotTrackEnabled, parseYesNoFlag, reportUsageStats, sha256Hex } from "@/utils/telemetry";
import { buildShareUrl, parseCelebrationParams } from "@/utils/urlUtils";
import { initialConfig, LANGUAGES, SCRIPT, setConfig } from "./helpers";

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("emoji kits", () => {
    it("turns keywords into emojis and drops unknown words", () => {
        expect(["🎂", " Heart ", "", "  ", "nonsense"].map(normalizeToEmoji)).toEqual(["🎂", expect.stringMatching(/\p{Extended_Pictographic}/u), "", "", ""]);
    });

    it("adds emojis for interests and falls back to the family kit", () => {
        const kit = getTemplateEmojiKit({ relationship: undefined, gender: "other", favoriteEmojis: undefined, interests: ["Fast cars", "chess club"] } as never);
        expect(kit.relationship).toBe("family");
        expect(kit.celebration).toContain("🏎️");
        expect(getTemplateEmojiKit({ relationship: "neighbour", gender: "male", interests: undefined, favoriteEmojis: [] } as never).cursor).toEqual(
            getTemplateEmojiKit({ relationship: "family", gender: "male", interests: [], favoriteEmojis: [] }).cursor);
        expect(getRelationshipEmojiKit("neighbour" as never)).toBe(getRelationshipEmojiKit("family"));
        expect(pickTemplateEmoji([])).toBe("✨");
    });
});

describe("relationships and genders", () => {
    it("recognizes everyday words", () => {
        const words = { "my wife": "partner", bestie: "friend", grandpa: "grandfather", grandma: "grandmother", brother: "brother", sister: "sister", dad: "father", mom: "mother",
            uncle: "uncle", aunt: "aunt", cousin: "cousin", son: "son", daughter: "daughter", guardian: "guardian", sibling: "sibling", work: "colleague", teacher: "mentor", neighbour: "family", " ": "family", "": "family" };
        expect(Object.fromEntries(Object.keys(words).map((word) => [word, normalizeRelationship(word)]))).toEqual(words);
        expect(["girl", "he", " ", undefined, "robot"].map(normalizeGender)).toEqual(["female", "male", "other", "other", "other"]);
    });
});

describe("letters", () => {
    it("writes every letter with the name in it", () => {
        type Letters = { [key: string]: ((name: string) => string) | Letters };
        const all = (letters: Letters): string[] => Object.values(letters).flatMap((letter) => typeof letter === "function" ? [letter("Aria")] : all(letter));
        for (const catalog of [EMOTIONAL_LETTERS, FRENCH_EMOTIONAL_LETTERS, BENGALI_EMOTIONAL_LETTERS, HINDI_EMOTIONAL_LETTERS]) {
            const letters = all(catalog as unknown as Letters);
            expect(letters.length).toBeGreaterThan(15);
            letters.forEach((letter) => expect(letter).toContain("Aria"));
        }
    });
});

describe("family profiles", () => {
    it("lists every problem of a broken profile", () => {
        expect(validateFamilyMemberProfile({})).toEqual(["id is required", "schemaVersion is required", "memberType must be a registered family template type", "basicInfo.fullName is required"]);
        const profile = createFamilyMemberProfile("sister", "Aria", undefined);
        expect(validateFamilyMemberProfile({ ...profile, basicInfo: { ...profile.basicInfo, dateOfBirth: new Date("nope") }, relationship: { ...profile.relationship, closenessLevel: 11 as never } })).toHaveLength(2);
        expect(getAllFamilyTemplateDefinitions()).toContain(getFamilyTemplateDefinition("sister"));
    });

    it("moves old profiles to the new format", () => {
        expect(migrateLegacyFamilyMember({ type: "brother", name: "Bo" })).toMatchObject({ memberType: "brother", basicInfo: { fullName: "Bo" } });
        expect(migrateLegacyFamilyMember({})).toMatchObject({ memberType: "custom", basicInfo: { fullName: "Family Member" }, specialized: { customTypeLabel: "Legacy member", customSections: {} } });
        expect(migrateLegacyFamilyMember({ type: "neighbour", profileData: { pet: "cat" } })).toMatchObject({ specialized: { customTypeLabel: "neighbour", customSections: { pet: "cat" } } });
    });
});

describe("page metadata", () => {
    it.each(LANGUAGES)("describes the page with and without a name in %s", (language) => {
        document.head.innerHTML = "";
        const description = () => document.querySelector('meta[name="description"]')!.getAttribute("content")!;
        setConfig({ language });
        const { rerender } = renderHook(({ name }) => useDynamicSEO({ ...initialConfig, language, name, relationship: undefined } as never), { initialProps: { name: "" } });
        expect(description()).toMatch(SCRIPT[language]);
        const unnamed = document.title;
        rerender({ name: "Aria" });
        expect(document.title).toContain("Aria");
        expect(document.title).not.toBe(unnamed);
        expect(description()).toContain("Aria");
        expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    });
});

describe("links", () => {
    it("reads photos, captions and the lock from a link", () => {
        expect(parseBirthdayUrlParams("?photos=https://photos.test/a.jpg|https://photos.test/b.jpg&captions=Lake|Sea&gender=girl&lock=no")).toMatchObject({
            photos: ["https://photos.test/a.jpg", "https://photos.test/b.jpg"], photoCaptions: ["Lake", "Sea"], gender: "female", passwordRequired: false });
        expect(parseBirthdayUrlParams("?photo=https://photos.test/a.jpg, https://photos.test/b.jpg&captions=Lake, Sea").photos).toHaveLength(2);
        expect(parseBirthdayUrlParams("?photo=|")).toEqual({});
        expect(parseBirthdayUrlParams("?color=nope&age=900&speed=warp")).toEqual({});
    });

    it("returns no settings when the link cannot be read", () => {
        vi.stubGlobal("URLSearchParams", class { constructor() { throw new Error("broken"); } });
        expect(parseBirthdayUrlParams("?name=Aria")).toEqual({});
    });

    it("works without a browser window", () => {
        vi.stubGlobal("window", undefined);
        expect(parseBirthdayUrlParams()).toEqual({});
        expect(parseBirthdayUrlParams("?name=Aria")).toEqual({ name: "Aria" });
        expect(buildShareUrl({ includeUtm: false })).toMatch(/^https:\/\/.+\/$/);
        expect(isDoNotTrackEnabled()).toBe(false);
    });

    it("shares only what differs from the defaults", () => {
        const url = new URL(buildShareUrl({ baseUrl: "https://bloom.test/", name: " Aria ", relationship: "friend", language: "fr", age: 25, senderName: "Sam", color: "#00ff00", phase: "main", includeUtm: false }));
        expect(Object.fromEntries(url.searchParams)).toEqual({ name: "Aria", rel: "friend", lang: "fr", age: "25", sender: "Sam", color: "#00ff00", phase: "main" });
        expect(buildShareUrl({ baseUrl: "https://bloom.test/", relationship: "partner", language: "en", age: null, color: "#FF2A6D", includeUtm: false } as never)).toBe("https://bloom.test/");
        expect(new URL(buildShareUrl({})).searchParams.get("utm_source")).toBe("share");
        expect(parseCelebrationParams("")).toEqual({});
        const everything = parseCelebrationParams(url.search);
        expect(everything).toMatchObject({ name: "Aria" });
        expect(parseCelebrationParams("?to=Bo&archetype=friend&locale=hi&from=Sam&theme=red&utm_source=x")).toMatchObject({ name: "Bo" });
    });
});

describe("dates", () => {
    const today = new Date(2026, 3, 20);
    it("accepts Date objects as well as text", () => {
        expect(getDaysUntilBirthday(new Date(2001, 3, 24), today)).toBe(4);
        expect(getDaysUntilBirthday(new Date("nope"), today)).toBe(0);
        expect(getDaysUntilBirthday("nope", today)).toBe(0);
        expect(calculateAge(new Date(2001, 3, 24), today)).toBe(24);
        expect(calculateAge(new Date("nope"), today)).toBeNull();
        expect(calculateAge("nope", today)).toBeNull();
        expect(formatBirthdayDisplay(new Date(2001, 3, 24))).toBe("April 24");
        expect(formatBirthdayDisplay("2001-04-24")).toBe("April 24");
        expect([null, "nope", new Date("nope")].map((date) => formatBirthdayDisplay(date))).toEqual(["", "", ""]);
    });

    it("understands short dates in both orders", () => {
        expect(parseRawBirthdayDate("24/04")).toMatchObject({ month: "04", day: "24" });
        expect(parseRawBirthdayDate("04-24")).toMatchObject({ month: "04", day: "24" });
        expect(parseRawBirthdayDate("99/99")).toBeNull();
    });
});

describe("media links", () => {
    it("rejects values that are not media", () => {
        expect([undefined, "''", 5].map((value) => normalizeImageUrl(value as never))).toEqual(["", "", ""]);
        expect([null, "''", "none", "https://placehold.co/1", "ftp://photos.test/a.jpg", "no url"].map(isRealImageUrl)).toEqual(Array(6).fill(false));
        expect(["./a.jpg", "/a.jpg", "data:image/png;base64,A"].map(isRealImageUrl)).toEqual([true, true, true]);
        expect([null, "https://["].map(isDirectVideoFile)).toEqual([false, false]);
        expect([null, " ", "0", "/2", "https://example.com/a.mp4", "ftp://films.test/a", "https://["].map(isValidVideoUrl)).toEqual(Array(7).fill(false));
    });

    it("makes Dropbox links direct", () => {
        expect(normalizeImageUrl("https://www.dropbox.com/s/x/a.jpg?dl=0")).toMatch(/\?raw=1$/);
        expect(normalizeImageUrl("https://www.dropbox.com/s/x/a.jpg")).toMatch(/\?raw=1$/);
        expect(normalizeImageUrl("https://www.dropbox.com/s/x/a.jpg?rlkey=1")).toMatch(/&raw=1$/);
        expect(normalizeImageUrl("https://www.dropbox.com/s/x/a.jpg?dl=1")).toMatch(/\?dl=1$/);
    });

    it.each([
        ["//youtu.be/abc", "https://www.youtube.com/embed/abc"],
        ["youtube.com/watch?v=abc", "https://www.youtube.com/embed/abc"],
        ["https://www.youtube.com/shorts/abc", "https://www.youtube.com/embed/abc"],
        ["https://www.youtube.com/watch", null],
        ["https://www.youtube-nocookie.com/embed/abc?start=5", "https://www.youtube-nocookie.com/embed/abc?start=5"],
        ["https://www.youtube-nocookie.com/abc", null],
        ["https://vimeo.com/123/secret", "https://player.vimeo.com/video/123?h=secret"],
        ["https://player.vimeo.com/video/123", "https://player.vimeo.com/video/123"],
        ["https://vimeo.com/about", null],
        ["ftp://youtube.com/watch?v=abc", null],
        ["https://films.test/get?file=a.mp4", null],
        ["https://films.test/watch", null],
    ])("embeds %s", (url, expected) => {
        expect(getVideoEmbedUrl(url)).toBe(expected);
    });
});

describe("password", () => {
    it("never accepts an empty answer", () => {
        expect(["", "   ", undefined].map((input) => validateCelebrationPassword(input as never, { password: "tulip" }))).toEqual([false, false, false]);
        expect(validateCelebrationPassword(" TULIP ", { password: "tulip" })).toBe(true);
    });
});

describe("usage statistics", () => {
    const allowed = { isDev: false, buildSiteHash: "a".repeat(64), endpoint: "https://stats.test" };
    const onSite = () => vi.stubGlobal("window", { location: { hostname: "bloom.pages.dev", origin: "https://bloom.pages.dev" }, sessionStorage: { getItem: () => null, setItem: vi.fn() } });
    const okay = () => vi.fn<typeof fetch>().mockResolvedValue({ ok: true } as Response);

    it("reads yes and no in many spellings", () => {
        expect(["yes", "ON", "no", "0", "", "perhaps", undefined].map((flag) => parseYesNoFlag(flag))).toEqual([true, true, false, false, true, true, true]);
    });

    it("sends nothing in development, without a window, or when nobody wants it", async () => {
        const fetchImpl = okay();
        expect(await reportUsageStats()).toBe(false);
        onSite();
        expect(await reportUsageStats({ ...allowed, reportSite: "no", reportVisitors: "no", fetchImpl })).toBe(false);
        vi.stubGlobal("window", undefined);
        expect(await reportUsageStats({ ...allowed, fetchImpl })).toBe(false);
        expect(fetchImpl).not.toHaveBeenCalled();
    });

    it("sends only a hash, even when the session storage is blocked", async () => {
        const fetchImpl = okay();
        vi.stubGlobal("window", { location: { hostname: "bloom.pages.dev", origin: "https://bloom.pages.dev" }, get sessionStorage() { throw new Error("blocked"); } });
        await reportUsageStats({ ...allowed, buildSiteHash: undefined, fetchImpl });
        const [url, request] = fetchImpl.mock.calls[0];
        const body = JSON.parse(String(request!.body));
        expect(url).toBe("https://stats.test");
        expect(body).toMatchObject({ hash: await sha256Hex("birthday-bloom:https://bloom.pages.dev"), platform: "cloudflare", recordSite: true, recordVisit: true });
        expect(JSON.stringify(body)).not.toContain("bloom.pages.dev");
    });

    it("sends nothing when the address cannot be hashed", async () => {
        const fetchImpl = okay();
        onSite();
        vi.stubGlobal("crypto", {});
        expect(await sha256Hex("x")).toBeNull();
        expect(await reportUsageStats({ ...allowed, buildSiteHash: "", fetchImpl })).toBe(false);
        vi.stubGlobal("crypto", { subtle: { digest: () => Promise.reject(new Error("no")) } });
        expect(await sha256Hex("x")).toBeNull();
        expect(fetchImpl).not.toHaveBeenCalled();
    });

    it("uses the browser's fetch by default", async () => {
        const fetchDefault = okay();
        onSite();
        vi.stubGlobal("fetch", fetchDefault);
        await reportUsageStats({ isDev: false, buildSiteHash: "a".repeat(64) });
        expect(fetchDefault).toHaveBeenCalledTimes(1);
    });
});


describe("two-part calendar dates", () => {
  it.each(["02/31", "31/02", "02/30", "04/31", "31/04", "06/31", "09/31", "11/31"])(
    "rejects the impossible date %s",
    (input) => {
      expect(parseRawBirthdayDate(input)).toBeNull();
    },
  );

  it("still accepts February 29 without a year", () => {
    expect(parseRawBirthdayDate("02/29")).toMatchObject({ month: "02", day: "29" });
    expect(parseRawBirthdayDate("29/02")).toMatchObject({ month: "02", day: "29" });
  });

  it("still accepts month-end dates that exist", () => {
    expect(parseRawBirthdayDate("01/31")).toMatchObject({ month: "01", day: "31" });
    expect(parseRawBirthdayDate("04/30")).toMatchObject({ month: "04", day: "30" });
  });
});
