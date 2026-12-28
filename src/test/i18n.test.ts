import { describe, expect, it } from "vitest";
import { getTranslationValue, interpolate, translations } from "@/i18n";
import { normalizeLanguage } from "@/i18n/languageUtils";
import { frTranslations } from "@/i18n/locales/fr";

describe("language tags", () => {
    it.each([
        [" fr-FR ", "fr"], ["fr-CA", "fr"], ["hi-IN", "hi"], ["BN-bd", "bn"],
        ["bn-Beng-BD", "bn"], ["en-US", "en"], ["in", "en"], ["IN-id", "en"],
        ["fr--CA", "en"], ["es-FR", "en"],
    ])("normalizes %s to %s", (tag, expected) => {
        expect(normalizeLanguage(tag)).toBe(expected);
    });
});

describe("translation placeholders", () => {
    it("matches keys literally and does not reinterpret inserted values", () => {
        expect(interpolate("{a.b} {{a.b}} {axb} {a[}", { "a.b": "$& {x}", "a[": 0, x: 1 }))
            .toBe("$& {x} $& {x} {axb} 0");
    });

    it("preserves literal $ replacement patterns in interpolated values", () => {
        expect(interpolate("Hi {name}", { name: "A$&B" })).toBe("Hi A$&B");
        expect(interpolate("Hi {{name}}", { name: "A$1B" })).toBe("Hi A$1B");
        expect(interpolate("Hi {name}", { name: "$$ $` $'" })).toBe("Hi $$ $` $'");
    });

    it("treats regex metacharacters in keys as literal placeholder names", () => {
        expect(interpolate("Hi {user.name}", { "user.name": "Ada", userXname: "Eve" })).toBe("Hi Ada");
        expect(interpolate("Hi {a[}", { "a[": "ok" })).toBe("Hi ok");
        expect(interpolate("{a*} {abc}", { "a*": "star", abc: "plain" })).toBe("star plain");
    });

    it("keeps missing placeholders and returns the key for a namespace", () => {
        expect(interpolate("{{missing}} {name}", { name: "Lee" })).toBe("{{missing}} Lee");
        expect(getTranslationValue("fr", "gift")).toBe("gift");
        expect(getTranslationValue("hi", "common.unknown")).toBe("common.unknown");
    });

    it.each(Object.keys(translations))("includes the name and score in %s", (lang) => {
        const summary = getTranslationValue(lang, "quiz.scoreSummary", { name: "Camille", score: 3, total: 5 });
        expect(summary).toContain("Camille");
        expect(summary).toContain("3");
        expect(summary).toContain("5");
        expect(summary).not.toContain("{");
    });

    it("keeps the gift code separate from the French label", () => {
        expect(translations.fr).toBe(frTranslations);
        expect(frTranslations.gift.yourCode).not.toContain("{code}");
        expect(frTranslations.gift.partyTitle).toBe("La surprise approche !");
        expect(frTranslations.gift.revealTitle).toBe("Surprise dévoilée !");
    });
});

describe("birthday ages", () => {
    it.each(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "111th"])(
        "uses %s for English", (ordinal) => {
            const age = parseInt(ordinal, 10);
            expect(getTranslationValue("en-US", "common.happyNthBirthday", { age }))
                .toBe(`Happy ${ordinal} Birthday`);
        },
    );

    it("uses locale-specific suffixes", () => {
        const greeting = (lang: string, age: number) => getTranslationValue(lang, "common.happyNthBirthday", { age });
        expect(greeting("fr-FR", 1)).toContain("1er");
        expect(greeting("fr", 21)).toContain("21e");
        expect(greeting("hi-IN", 21)).toContain("21वां");
        expect(greeting("bn-BD", 21)).toContain("21তম");
    });
});
