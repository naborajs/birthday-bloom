import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";
import { TranslationSchema } from "./types";
import { enTranslations } from "./locales/en";
import { hiTranslations } from "./locales/hi";
import { bnTranslations } from "./locales/bn";
import { frTranslations } from "./locales/fr";
import { SupportedLanguage, normalizeLanguage } from "./languageUtils";

export type { SupportedLanguage };
export { normalizeLanguage };

export const translations: Record<SupportedLanguage, TranslationSchema> = {
    en: enTranslations,
    hi: hiTranslations,
    bn: bnTranslations,
    fr: frTranslations,
};

export const getTranslation = (lang?: string): TranslationSchema => {
    const language = normalizeLanguage(lang);
    return translations[language] || enTranslations;
};

export const interpolate = (text: string, params?: Record<string, string | number>): string => {
    if (!params) return text;
    return text.replace(/\{\{([^{}]+)\}\}|\{([^{}]+)\}/g, (token, doubleKey, singleKey) => {
        const key = doubleKey ?? singleKey;
        return Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : token;
    });
};

const lookup = (dict: TranslationSchema, keyPath: string): string | undefined => {
    let current: unknown = dict;
    for (const key of keyPath.split('.')) {
        if (!current || typeof current !== 'object' || !Object.prototype.hasOwnProperty.call(current, key)) {
            return undefined;
        }
        current = (current as Record<string, unknown>)[key];
    }
    return typeof current === 'string' ? current : undefined;
};

const englishOrdinals = new Intl.PluralRules('en', { type: 'ordinal' });

const birthdayAge = (language: SupportedLanguage, age: number): string => {
    if (language === 'fr') return age === 1 ? '1er' : `${age}e`;
    if (language !== 'en') return String(age);
    switch (englishOrdinals.select(age)) {
        case 'one': return `${age}st`;
        case 'two': return `${age}nd`;
        case 'few': return `${age}rd`;
        default: return `${age}th`;
    }
};

export const getTranslationValue = (lang: string, keyPath: string, params?: Record<string, string | number>): string => {
    const language = normalizeLanguage(lang);
    const text = lookup(translations[language], keyPath) ?? lookup(enTranslations, keyPath);
    if (text === undefined) return keyPath;
    if (keyPath === 'common.happyNthBirthday' && params?.age !== undefined) {
        const age = Number(params.age);
        if (Number.isInteger(age)) {
            return interpolate(text, { ...params, age: birthdayAge(language, age) });
        }
    }
    return interpolate(text, params);
};

export const useTranslation = () => {
    const rawLanguage = useBirthdayStore(state => state.config.language);
    const language = normalizeLanguage(rawLanguage);
    const currentTranslations = translations[language] || enTranslations;

    const t = (keyPath: string, params?: Record<string, string | number>): string => {
        return getTranslationValue(language, keyPath, params);
    };

    return {
        t,
        language,
        isHindi: language === 'hi',
        isBengali: language === 'bn',
        isFrench: language === 'fr',
        translations: currentTranslations,
    };
};
