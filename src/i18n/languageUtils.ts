export type SupportedLanguage = 'en' | 'hi' | 'bn' | 'fr';

/**
 * Normalizes any language code or alias to one of the 4 supported canonical locales.
 * Zero external dependencies to prevent circular dependency cycles.
 */
export const normalizeLanguage = (lang?: unknown): SupportedLanguage => {
    if (!lang) return 'en';
    const normalized = String(lang).toLowerCase().trim();
    if (normalized.includes('-')) {
        try {
            const { language } = new Intl.Locale(normalized);
            return language === 'fr' || language === 'bn' || language === 'hi' ? language : 'en';
        } catch {
            return 'en';
        }
    }
    if (
        normalized === 'fr' ||
        normalized === 'french' ||
        normalized === 'francais' ||
        normalized === 'française' ||
        normalized === 'francaise'
    ) {
        return 'fr';
    }
    if (
        normalized === 'bn' ||
        normalized === 'bengali' ||
        normalized === 'bangla'
    ) {
        return 'bn';
    }
    if (
        normalized === 'hi' ||
        normalized === 'hindi'
    ) {
        return 'hi';
    }
    return 'en';
};

const englishOrdinals = new Intl.PluralRules('en', { type: 'ordinal' });

export const englishOrdinal = (value: number): string => {
    switch (englishOrdinals.select(value)) {
        case 'one': return `${value}st`;
        case 'two': return `${value}nd`;
        case 'few': return `${value}rd`;
        default: return `${value}th`;
    }
};

// "année" is feminine, unlike the "anniversaire" in common.happyNthBirthday
export const frenchYearOrdinal = (value: number): string => (value === 1 ? '1re' : `${value}e`);

// Oblique masculine forms, as used before "साल का"
const HINDI_IRREGULAR_ORDINALS: Record<number, string> = { 1: 'पहले', 2: 'दूसरे', 3: 'तीसरे', 4: 'चौथे', 6: 'छठे' };

export const hindiYearOrdinal = (value: number): string => HINDI_IRREGULAR_ORDINALS[value] ?? `${value}वें`;
