import {
    parseRawBirthdayDate,
    formatDateByPattern,
    type ParsedDate,
} from "./dateUtils";

export { parseRawBirthdayDate, type ParsedDate };

/**
 * Generates formatted password string from raw birthday date input.
 */
export const generatePasswordFromDate = (
    rawDate: string | null | undefined,
    format: string = 'MMDD'
): string => {
    const parsed = parseRawBirthdayDate(rawDate);
    if (!parsed) return '';
    return formatDateByPattern(parsed, format);
};

/**
 * Resolves the birthday date parts used for date-derived passwords.
 * A missing or Invalid Date falls back to the raw env value; null means no usable date.
 */
const resolveBirthdayParts = (birthdayDate?: Date | string | null): ParsedDate | null => {
    if (birthdayDate instanceof Date && !isNaN(birthdayDate.getTime())) {
        return {
            year: String(birthdayDate.getFullYear()),
            month: String(birthdayDate.getMonth() + 1).padStart(2, '0'),
            day: String(birthdayDate.getDate()).padStart(2, '0'),
        };
    }
    const rawDate = typeof birthdayDate === 'string' ? birthdayDate : '';
    return parseRawBirthdayDate(rawDate || import.meta.env.VITE_BIRTHDAY_DATE);
};

/**
 * Resolves the effective celebration password, falling back to birthday-derived formats.
 */
export const getEffectivePassword = (config: {
    password?: string;
    birthdayDate?: Date | string | null;
    passwordFormat?: string;
}): string => {
    if (config.password && config.password.trim().length > 0) {
        return config.password.trim();
    }
    const parsed = resolveBirthdayParts(config.birthdayDate);
    return parsed ? formatDateByPattern(parsed, config.passwordFormat || 'MMDD') : '';
};

/**
 * Resolves all valid passwords that can unlock the celebration:
 * - Only the custom configured password, when one is set
 * - Otherwise the birthday date in all common formats (MMDD, DDMM, YYYYMMDD, DDMMYYYY, YYYY-MM-DD, DD-MM, MM-DD, YYYY, etc.)
 */
export const getAllValidPasswords = (config: {
    password?: string;
    birthdayDate?: Date | string | null;
    passwordFormat?: string;
}): string[] => {
    // 1. A custom password replaces the guessable birthday date formats
    if (config.password && config.password.trim().length > 0) {
        return [config.password.trim()];
    }

    // 2. Birthday Date derived passwords
    const valid = new Set<string>();
    const parsed = resolveBirthdayParts(config.birthdayDate);

    if (parsed) {
        const { year, month, day } = parsed;
        // Add all common birthday date formats
        valid.add(`${month}${day}`);           // MMDD (e.g. 1018)
        valid.add(`${day}${month}`);           // DDMM (e.g. 1810)
        valid.add(`${year}${month}${day}`);   // YYYYMMDD
        valid.add(`${day}${month}${year}`);   // DDMMYYYY
        valid.add(`${year}-${month}-${day}`); // YYYY-MM-DD
        valid.add(`${day}-${month}-${year}`); // DD-MM-YYYY
        valid.add(`${day}/${month}/${year}`); // DD/MM/YYYY
        valid.add(`${month}/${day}/${year}`); // MM/DD/YYYY
        valid.add(`${month}-${day}`);          // MM-DD
        valid.add(`${day}-${month}`);          // DD-MM
        valid.add(`${month}/${day}`);          // MM/DD
        valid.add(`${day}/${month}`);          // DD/MM
        valid.add(year);                       // YYYY
        if (config.passwordFormat) {
            valid.add(formatDateByPattern(parsed, config.passwordFormat));
        }
    }

    return Array.from(valid);
};

/**
 * Validates whether the user's entered passcode matches an acceptable password
 * (the custom secret password, or the celebrant's birthday in any common format if none is set).
 * Case-insensitive and whitespace-trimmed. Punctuation is ignored only for birthday dates.
 */
export const validateCelebrationPassword = (
    input: string,
    config: {
        password?: string;
        birthdayDate?: Date | string | null;
        passwordFormat?: string;
    }
): boolean => {
    if (!input || typeof input !== 'string') return false;
    const cleanInput = input.trim();
    if (!cleanInput) return false;

    const lowerInput = cleanInput.toLowerCase();
    const customPassword = config.password?.trim();
    if (customPassword) return lowerInput === customPassword.toLowerCase();

    const alphanumericInput = lowerInput.replace(/[^a-z0-9]/g, '');

    const candidates = getAllValidPasswords(config);
    for (const cand of candidates) {
        const lowerCand = cand.toLowerCase();
        // Direct exact match (case-insensitive)
        if (lowerInput === lowerCand) return true;
        // Punctuation-stripped match (e.g. "18/10" matches "18-10" or "1810")
        const alphanumericCand = lowerCand.replace(/[^a-z0-9]/g, '');
        if (alphanumericInput && alphanumericCand && alphanumericInput === alphanumericCand) {
            return true;
        }
    }
    return false;
};

/**
 * Determines whether password protection gate is active for the current configuration.
 */
export const isPasswordRequired = (config: {
    password?: string;
    passwordRequired?: boolean;
}): boolean => {
    if (config.passwordRequired !== undefined) {
        return config.passwordRequired;
    }
    return !!config.password && config.password.trim().length > 0;
};

interface PasswordLockSettings {
    password?: string;
    passwordRequired?: boolean;
}

/**
 * Merges the lock settings from the URL with those from the environment.
 * A lock set in the environment always wins: the URL can neither switch it off
 * nor replace its password. Without one, the URL may add its own lock.
 */
export const resolvePasswordLock = (
    url: PasswordLockSettings,
    env: PasswordLockSettings & { birthdayDate?: Date | string | null; passwordFormat?: string }
): PasswordLockSettings => {
    if (isPasswordRequired(env)) {
        return { password: env.password, passwordRequired: true };
    }

    const password = url.password ?? env.password;
    const passwordRequired = url.passwordRequired ?? env.passwordRequired;

    // `?lock=true` with no password and no birthday date would be impossible to unlock
    if (passwordRequired && !getEffectivePassword({ ...env, password })) {
        return { password, passwordRequired: false };
    }
    return { password, passwordRequired };
};
