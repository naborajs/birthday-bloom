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
