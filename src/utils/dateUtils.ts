export interface ParsedDate {
    year: string;
    month: string;
    day: string;
}

/**
 * Creates a Date at local midnight. `new Date(50, 0, 1)` means 1950, so the year is set with setFullYear.
 */
const createLocalDate = (year: number, month: number, day: number): Date => {
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month - 1, day);
    return date;
};

/**
 * Checks that a calendar date exists. Uses UTC because a local time zone can skip a whole day,
 * as Pacific/Apia did on 2011-12-30.
 */
const isCalendarDate = (year: number, month: number, day: number): boolean => {
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

/**
 * Parses raw date string or ISO timestamp into structured year/month/day parts.
 */
export const parseRawBirthdayDate = (rawDate: string | null | undefined): ParsedDate | null => {
    if (!rawDate) return null;
    let clean = rawDate.trim().replace('TH', 'T');
    if (!clean) return null;

    // Fully matched two-part inputs (e.g. "32/12") must be validated before the
    // Date fallback, which would otherwise accept out-of-range values.
    const twoPartMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})$/);
    if (twoPartMatch) {
        const val1 = parseInt(twoPartMatch[1], 10);
        const val2 = parseInt(twoPartMatch[2], 10);
        const month = val1 > 12 ? val2 : val1;
        const day = val1 > 12 ? val1 : val2;
        if (month < 1 || month > 12 || day < 1 || day > 31) return null;
          if (!isCalendarDate(2000, month, day)) return null;
        return {
            year: String(new Date().getFullYear()),
            month: String(month).padStart(2, '0'),
            day: String(day).padStart(2, '0'),
        };
    }

    // Reject impossible dates such as 2021-02-31, with or without a time. Date would roll them into March.
    const calendarMatch = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (calendarMatch) {
        const year = calendarMatch[1];
        const month = calendarMatch[2].padStart(2, '0');
        const day = calendarMatch[3].padStart(2, '0');
        if (!isCalendarDate(Number(year), Number(month), Number(day))) return null;

        // Date-only values are calendar dates. `new Date("2000-05-15")` reads them as UTC
        // midnight, which is the previous day in time zones behind UTC.
        const time = clean.slice(calendarMatch[0].length);
        if (!time) return { year, month, day };

        // Use the ISO form so that Date accepts any valid time and rejects the rest.
        clean = `${year}-${month}-${day}${time}`;
    }

    const dateObj = new Date(clean);
    if (!isNaN(dateObj.getTime())) {
        const year = String(dateObj.getFullYear());
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        return { year, month, day };
    }

    const mdMatch = clean.match(/^(\d{1,2})[-/](\d{1,2})/);
    if (mdMatch) {
        const val1 = parseInt(mdMatch[1], 10);
        const val2 = parseInt(mdMatch[2], 10);
        const currentYear = String(new Date().getFullYear());
        const month = val1 > 12 ? val2 : val1;
        const day = val1 > 12 ? val1 : val2;
        // Reject out-of-range month/day values such as 99/99.
        if (month < 1 || month > 12 || day < 1 || day > 31) return null;
          if (!isCalendarDate(2000, month, day)) return null;
        return {
            year: currentYear,
            month: String(month).padStart(2, '0'),
            day: String(day).padStart(2, '0'),
        };
    }
    return null;
};

/**
 * Parses a raw birthday string into a Date at local midnight, or null if it is not a usable date.
 */
export const parseBirthdayDate = (rawDate: string | null | undefined): Date | null => {
    const parsed = parseRawBirthdayDate(rawDate);
    if (!parsed) return null;
    return createLocalDate(Number(parsed.year), Number(parsed.month), Number(parsed.day));
};

/**
 * Formats date parts according to a requested token pattern.
 */
export const formatDateByPattern = (
    parts: { year: string; month: string; day: string },
    format: string = 'MMDD'
): string => {
    const { year, month, day } = parts;
    const fmt = format.toUpperCase().trim();
    switch (fmt) {
        case 'DDMM': return `${day}${month}`;
        case 'YYYYMMDD': return `${year}${month}${day}`;
        case 'YYYY-MM-DD': return `${year}-${month}-${day}`;
        case 'MM-DD': return `${month}-${day}`;
        case 'DD-MM': return `${day}-${month}`;
        case 'YYYY': return year;
        case 'MMDD':
        default: return `${month}${day}`;
    }
};

/**
 * Calculates how many days remain until the next occurrence of a birthday.
 * Returns 0 if today is the birthday.
 */
export const getDaysUntilBirthday = (
    birthday: Date | string | null | undefined,
    referenceDate: Date = new Date()
): number => {
    let parsedMonth: number;
    let parsedDay: number;

    if (birthday instanceof Date) {
        if (isNaN(birthday.getTime())) return 0;
        parsedMonth = birthday.getMonth();
        parsedDay = birthday.getDate();
    } else {
        const parsed = parseRawBirthdayDate(birthday);
        if (!parsed) return 0;
        parsedMonth = parseInt(parsed.month, 10) - 1;
        parsedDay = parseInt(parsed.day, 10);
    }

    const currentYear = referenceDate.getFullYear();
    const today = new Date(currentYear, referenceDate.getMonth(), referenceDate.getDate());
    let nextBday = new Date(currentYear, parsedMonth, parsedDay);

    if (today.getTime() === nextBday.getTime()) {
        return 0;
    }

    if (today > nextBday) {
        nextBday = new Date(currentYear + 1, parsedMonth, parsedDay);
    }

    const diffMs = nextBday.getTime() - today.getTime();
    // Both dates are local midnights, so a DST change makes the gap an hour more or less than whole days.
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
};

/**
 * Determines if today is the birthday. Returns false if the birthday is missing or invalid.
 */
export const isTodayBirthday = (
    birthday: Date | string | null | undefined,
    referenceDate: Date = new Date()
): boolean => {
    // getDaysUntilBirthday also returns 0 for a missing or invalid birthday
    const date = birthday instanceof Date ? birthday : parseBirthdayDate(birthday);
    if (!date || isNaN(date.getTime())) return false;
    return getDaysUntilBirthday(birthday, referenceDate) === 0;
};

/**
 * Calculates current age from a birth date.
 */
export const calculateAge = (
    birthDate: Date | string | null | undefined,
    referenceDate: Date = new Date()
): number | null => {
    let birthYear: number;
    let birthMonth: number;
    let birthDay: number;

    if (birthDate instanceof Date) {
        if (isNaN(birthDate.getTime())) return null;
        birthYear = birthDate.getFullYear();
        birthMonth = birthDate.getMonth();
        birthDay = birthDate.getDate();
    } else {
        const parsed = parseRawBirthdayDate(birthDate);
        if (!parsed) return null;
        birthYear = parseInt(parsed.year, 10);
        birthMonth = parseInt(parsed.month, 10) - 1;
        birthDay = parseInt(parsed.day, 10);
    }

    let age = referenceDate.getFullYear() - birthYear;
    const monthDiff = referenceDate.getMonth() - birthMonth;

    if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < birthDay)) {
        age--;
    }

    return Math.max(0, age);
};

/**
 * Formats a birthday date for polite display.
 */
export const formatBirthdayDisplay = (
    birthday: Date | string | null | undefined,
    locale: string = "en-US"
): string => {
    if (!birthday) return "";
    let dateObj: Date;

    if (birthday instanceof Date) {
        dateObj = birthday;
    } else {
        const parsed = parseRawBirthdayDate(birthday);
        if (!parsed) return "";
        dateObj = createLocalDate(Number(parsed.year), Number(parsed.month), Number(parsed.day));
    }

    if (isNaN(dateObj.getTime())) return "";

    return dateObj.toLocaleDateString(locale, {
        month: "long",
        day: "numeric",
    });
};
