import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); window.history.replaceState({}, "", "/"); });

// The store reads its settings once, when it is loaded
const load = async (env: Record<string, string> = {}, search = "") => {
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
    window.history.replaceState({}, "", `/${search}`);
    vi.resetModules();
    return (await import("@/features/core/store/useBirthdayStore")).useBirthdayStore.getState();
};

describe("birthday settings from the environment", () => {
    it.each([
        ['["car", " music ", ""]', ["car", "music"]],
        ["[broken", []],
        ['{"a":1}', ['{"a":1}']],
        ["car | music", ["car", "music"]],
        ["car\nmusic", ["car", "music"]],
        ["car, music,", ["car", "music"]],
    ])("reads the list %j", async (raw, expected) => {
        expect((await load({ VITE_BIRTHDAY_INTERESTS: raw })).config.interests).toEqual(expected);
    });

    it.each([
        ["https://photos.test/a,b.jpg", ["https://photos.test/a,b.jpg"]],
        ["https://photos.test/a.jpg, https://photos.test/b.jpg", ["https://photos.test/a.jpg", "https://photos.test/b.jpg"]],
        ["data:image/png;base64,AAAA", ["data:image/png;base64,AAAA"]],
    ])("reads the photos %j", async (raw, expected) => {
        expect((await load({ VITE_PHOTOS: raw, VITE_PHOTO_1: raw })).config.photos).toEqual(expected);
    });

    it("reads switches, numbers and memories", async () => {
        const { config } = await load({
            VITE_SHOW_CAKE_SECTION: "off", VITE_SHOW_QUIZ_SECTION: "yes", VITE_SHOW_GIFT_SECTION: "maybe", VITE_REDUCED_MOTION: "true", VITE_SOUND_EFFECTS: "no",
            VITE_BIRTHDAY_AGE: "abc", VITE_PARTICLE_COUNT: "40", VITE_ANIMATION_INTENSITY: "low", VITE_PASSWORD_REQUIRED: "no",
            VITE_SPECIAL_MEMORIES: "The lake; https://photos.test/a.jpg |Home", VITE_THEME: "friend",
        });
        expect(config).toMatchObject({
            showCakeSection: false, showQuizSection: true, showGiftSection: true, reducedMotion: true, soundEffectsEnabled: false,
            age: null, particleCount: 40, animationIntensity: "low", passwordRequired: false, favoriteColor: "#00D2FF",
            specialMemories: [{ text: "The lake", image: "https://photos.test/a.jpg" }, { text: "Home", image: undefined }],
        });
    });

    it.each([["partner", "#FF2A6D", "slow", "romantic"], ["friend", "#00D2FF", "fast", "energetic"], ["mother", "#FF6B6B", "moderate", "warm"]])(
        "sets the color, pace and mood for %s", async (relationship, color, pacing, mood) => {
            const store = await load({ VITE_RELATIONSHIP: relationship });
            expect(store.config.favoriteColor).toBe(color);
            expect(store.getAnimationPacing()).toBe(pacing);
            expect(store.getMood()).toBe(mood);
            expect(store.getLanguage()).toBe("en");
        });

    it("builds a family profile from single settings", async () => {
        const { config } = await load({
            VITE_FAMILY_MEMBER_TYPE: "sister", VITE_BIRTHDAY_NAME: "Aria", VITE_BIRTHDAY_DATE: "2001-04-24", VITE_FAMILY_SIDE: "Maternal",
            VITE_FAMILY_PRIVACY: "private", VITE_FAMILY_CLOSENESS: "9", VITE_FAMILY_YEARS_KNOWN: "20", VITE_FAMILY_RELATIONSHIP_LABEL: "Little sister",
        });
        expect(config.familyProfile).toMatchObject({
            memberType: "sister", basicInfo: { fullName: "Aria" },
            relationship: { closenessLevel: 9, yearsKnown: 20, familySide: "maternal", relationshipLabel: "Little sister" },
            privacy: { defaultLevel: "private" },
        });
        const plain = await load({ VITE_FAMILY_MEMBER_TYPE: "uncle", VITE_BIRTHDAY_NAME: "", VITE_BIRTHDAY_DATE: "", VITE_FAMILY_SIDE: "left", VITE_FAMILY_PRIVACY: "", VITE_FAMILY_CLOSENESS: "0", VITE_FAMILY_YEARS_KNOWN: "", VITE_FAMILY_RELATIONSHIP_LABEL: "" });
        expect(plain.config.familyProfile).toMatchObject({ basicInfo: { fullName: "Family Member" }, relationship: { closenessLevel: 7 }, privacy: { defaultLevel: "family" } });
        expect(plain.config.familyProfile!.relationship.familySide).toBeUndefined();
    });

    it("prefers a complete family profile and ignores broken JSON", async () => {
        const profile = { id: "1", memberType: "aunt" };
        expect((await load({ VITE_FAMILY_PROFILE_JSON: JSON.stringify(profile) })).config.familyProfile).toEqual(profile);
        expect((await load({ VITE_FAMILY_PROFILE_JSON: "{broken" })).config.familyProfile).toBeUndefined();
    });

    describe.each(["color", "theme"])("%s URL parameter", (parameter) => {
        it.each([
            ["abc", "#abc"],
            ["#AbC", "#AbC"],
            ["aBc123", "#aBc123"],
            ["#ABC123", "#ABC123"],
        ])("accepts the valid hex color %s", async (value, expected) => {
            const { config } = await load({ VITE_BIRTHDAY_COLOR: "#123456" }, `?${parameter}=${encodeURIComponent(value)}`);
            expect(config.favoriteColor).toBe(expected);
        });

        it.each(["abcd", "#abcde", "abcdef0", "#abcdef01"])("keeps the configured color for invalid hex color %s", async (value) => {
            const { config } = await load({ VITE_BIRTHDAY_COLOR: "#123456" }, `?${parameter}=${encodeURIComponent(value)}`);
            expect(config.favoriteColor).toBe("#123456");
        });

        it("keeps the default relationship color for an invalid color without an environment override", async () => {
            const { config } = await load({
                VITE_BIRTHDAY_COLOR: "", VITE_THEME_COLOR: "", VITE_FAVORITE_COLOR: "", VITE_BIRTHDAY_RELATIONSHIP: "friend",
            }, `?${parameter}=12345`);
            expect(config.favoriteColor).toBe("#00D2FF");
        });
    });

    it("lets the link override every setting", async () => {
        const link = "?name=Bo&age=30&gender=male&rel=friend&color=00ff00&msg=Hi&sender=Sam&speed=fast&photos=https://photos.test/z.jpg&captions=Sea&showPhotos=no&sound=off&lang=fr&hint=Trip&pass=tulip";
        const { config } = await load({ VITE_BIRTHDAY_NAME: "Aria", VITE_PHOTOS: "https://photos.test/a.jpg", VITE_LANGUAGE: "hi" }, link);
        expect(config).toMatchObject({
            name: "Bo", age: 30, gender: "male", relationship: "friend", favoriteColor: "#00ff00", customMessage: "Hi", senderName: "Sam", animationSpeed: "fast",
            photos: ["https://photos.test/z.jpg"], photoCaptions: ["Sea"], showPhotoSection: false, soundEffectsEnabled: false, language: "fr", passwordHint: "Trip", password: "tulip", passwordRequired: true,
        });
    });
});

describe("media settings", () => {
    const media = async (env: Record<string, string>) => {
        for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
        vi.resetModules();
        return import("@/config/birthday");
    };

    it("reads quoted photos and a disabled sound", async () => {
        const { PHOTO_ASSETS, AUDIO_ASSETS } = await media({ VITE_PHOTOS: "'https://photos.test/a.jpg|https://photos.test/b.jpg|https://photos.test/c.jpg'", VITE_SOUND_EFFECTS: "Off" });
        expect(Object.values(PHOTO_ASSETS).slice(0, 3)).toEqual(["https://photos.test/a.jpg", "https://photos.test/b.jpg", "https://photos.test/c.jpg"]);
        expect(AUDIO_ASSETS.soundEffectsEnabled).toBe(false);
    });

    it("treats written-out empty values as missing", async () => {
        const { PHOTO_ASSETS, AUDIO_ASSETS } = await media({ VITE_PHOTOS: "null", VITE_PHOTO_1: "undefined", VITE_SOUND_EFFECTS: "" });
        expect(PHOTO_ASSETS.photo1).toBeNull();
        expect(AUDIO_ASSETS.soundEffectsEnabled).toBe(true);
    });
});
