// Intl.Segmenter is missing from the ES2020 lib typings
interface GraphemeSegmenter {
    segment(text: string): Iterable<{ segment: string }>;
}

interface IntlWithSegmenter {
    Segmenter?: new (
        locale: string | undefined,
        options: { granularity: "grapheme" }
    ) => GraphemeSegmenter;
}

// Firefox only got Intl.Segmenter in 125. This matches a flag, or one character plus whatever
// attaches to it: conjuncts (virama + letter), joined emojis, matras and skin tones.
const FALLBACK_GRAPHEME =
    /\p{Regional_Indicator}{2}|[\s\S](?:[\u094d\u09cd]\u200d?\p{L}|\u200d\p{Extended_Pictographic}|[\p{M}\p{Grapheme_Extend}\p{Emoji_Modifier}\u200d])*/gu;

const segmenters = new Map<string | undefined, GraphemeSegmenter>();

const getSegmenter = (locale?: string): GraphemeSegmenter | undefined => {
    const { Segmenter } = Intl as unknown as IntlWithSegmenter;
    if (!Segmenter) return undefined;

    let segmenter = segmenters.get(locale);
    if (!segmenter) {
        segmenter = new Segmenter(locale, { granularity: "grapheme" });
        segmenters.set(locale, segmenter);
    }
    return segmenter;
};

/**
 * Splits text into the characters a reader sees, so typing animations never cut
 * an emoji or a Hindi/Bengali conjunct in half.
 */
export const splitGraphemes = (text: string, locale?: string): string[] => {
    const segmenter = getSegmenter(locale);
    if (segmenter) return Array.from(segmenter.segment(text), (s) => s.segment);
    return text.match(FALLBACK_GRAPHEME) ?? [];
};
