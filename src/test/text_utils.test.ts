import { describe, it, expect, vi, afterEach } from "vitest";
import { splitGraphemes } from "@/utils/textUtils";

const CASES: [string, string[]][] = [
    ["👨‍👩‍👧‍👦", ["👨‍👩‍👧‍👦"]],
    ["I ❤️ you", ["I", " ", "❤️", " ", "y", "o", "u"]],
    ["👍🏽🇮🇳", ["👍🏽", "🇮🇳"]],
    ["सरप्राइज", ["स", "र", "प्रा", "इ", "ज"]],
    ["জন্মদিন", ["জ", "ন্ম", "দি", "ন"]],
    ["", []],
];

describe("splitGraphemes", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each(CASES)("keeps every character whole in '%s'", (text, expected) => {
        expect(splitGraphemes(text)).toEqual(expected);
    });

    it.each(CASES)("does the same for '%s' without Intl.Segmenter", (text, expected) => {
        vi.stubGlobal("Intl", {});
        expect(splitGraphemes(text)).toEqual(expected);
    });

    it("creates one segmenter per locale and reuses it", async () => {
        // Fresh copy of the module, so the fake segmenters below don't stay in the shared cache
        vi.resetModules();
        const { splitGraphemes } = await import("@/utils/textUtils");
        const created: string[] = [];
        vi.stubGlobal("Intl", {
            Segmenter: class {
                constructor(locale: string) {
                    created.push(locale);
                }
                segment(text: string) {
                    return [{ segment: text }];
                }
            },
        });

        splitGraphemes("a", "fr");
        splitGraphemes("b", "fr");
        splitGraphemes("c", "hi");
        expect(created).toEqual(["fr", "hi"]);
    });
});
