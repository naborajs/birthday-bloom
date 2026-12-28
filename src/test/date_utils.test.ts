import { afterEach, describe, it, expect, vi } from "vitest";
import {
    getDaysUntilBirthday,
    isTodayBirthday,
    calculateAge,
    formatBirthdayDisplay,
    parseBirthdayDate,
    parseRawBirthdayDate,
} from "@/utils/dateUtils";
import { validateCelebrationPassword, getAllValidPasswords } from "@/utils/password";

describe("dateUtils", () => {
    describe("getDaysUntilBirthday", () => {
        it("returns 0 if today is the birthday", () => {
            const today = new Date(2026, 3, 24); // April 24, 2026
            const days = getDaysUntilBirthday("2026-04-24", today);
            expect(days).toBe(0);
        });

        it("calculates positive days when birthday is later in the current year", () => {
            const refDate = new Date(2026, 3, 20); // April 20, 2026
            const days = getDaysUntilBirthday("2026-04-24", refDate);
            expect(days).toBe(4);
        });

        it("calculates days rolling into next year when birthday has passed", () => {
            const refDate = new Date(2026, 4, 1); // May 1, 2026
            const days = getDaysUntilBirthday("2026-04-24", refDate);
            expect(days).toBeGreaterThan(300);
        });

        it("handles null and undefined dates gracefully", () => {
            expect(getDaysUntilBirthday(null)).toBe(0);
            expect(getDaysUntilBirthday(undefined)).toBe(0);
        });
    });

    describe("isTodayBirthday", () => {
        it("returns true when current date matches birthday", () => {
            const today = new Date(2026, 3, 24);
            expect(isTodayBirthday("2026-04-24", today)).toBe(true);
        });

        it("returns false when date does not match", () => {
            const today = new Date(2026, 3, 20);
            expect(isTodayBirthday("2026-04-24", today)).toBe(false);
        });

        it.each(["2021-02-31", "not a date", "", null, undefined, new Date(NaN)])("returns false for %s", (birthday) => {
            expect(isTodayBirthday(birthday, new Date(2026, 3, 24))).toBe(false);
        });
    });

    describe("calculateAge", () => {
        it("calculates exact age before birthday in current year", () => {
            const refDate = new Date(2026, 2, 1); // March 1, 2026
            const age = calculateAge("2000-04-24", refDate);
            expect(age).toBe(25);
        });

        it("calculates exact age after birthday in current year", () => {
            const refDate = new Date(2026, 5, 1); // June 1, 2026
            const age = calculateAge("2000-04-24", refDate);
            expect(age).toBe(26);
        });

        it("returns null for invalid inputs", () => {
            expect(calculateAge("invalid-date")).toBeNull();
            expect(calculateAge(null)).toBeNull();
        });
    });

    describe("formatBirthdayDisplay", () => {
        it("formats birthday month and day in polite en-US", () => {
            const formatted = formatBirthdayDisplay("2026-04-24", "en-US");
            expect(formatted).toBe("April 24");
        });

        it("returns empty string on empty input", () => {
            expect(formatBirthdayDisplay(null)).toBe("");
            expect(formatBirthdayDisplay("")).toBe("");
        });
    });

    describe("time zones", () => {
        afterEach(() => {
            vi.unstubAllEnvs();
        });

        // January offsets in minutes, to prove the time zone override took effect
        it.each([
            ["America/Los_Angeles", 480],
            ["America/New_York", 300],
            ["UTC", 0],
            ["Asia/Kolkata", -330],
        ])("keeps the calendar day of a YYYY-MM-DD birthday in %s", (timeZone, offset) => {
            vi.stubEnv("TZ", timeZone);
            expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(offset);

            expect(parseRawBirthdayDate("2000-05-15")).toEqual({ year: "2000", month: "05", day: "15" });
            expect(parseBirthdayDate("2000-05-15")).toEqual(new Date(2000, 4, 15));
            expect(formatBirthdayDisplay("2000-05-15", "en-US")).toBe("May 15");
            expect(isTodayBirthday("2000-05-15", new Date(2026, 4, 15))).toBe(true);
            expect(calculateAge("2000-05-15", new Date(2026, 4, 14))).toBe(25);
            expect(validateCelebrationPassword("0515", { birthdayDate: "2000-05-15" })).toBe(true);
        });

        it("accepts a calendar day that the local time zone skipped", () => {
            vi.stubEnv("TZ", "Pacific/Apia");
            // Samoa went from December 29 straight to December 31, 2011
            expect(new Date(2011, 11, 30).getDate()).toBe(31);

            expect(parseRawBirthdayDate("2011-12-30")).toEqual({ year: "2011", month: "12", day: "30" });
            expect(parseRawBirthdayDate("2011-12-30T12:00:00Z")).toEqual({ year: "2011", month: "12", day: "31" });
        });

        it("counts whole days across daylight saving changes", () => {
            vi.stubEnv("TZ", "America/New_York");
            // Clocks go forward on March 8 and back on November 1, 2026
            expect(getDaysUntilBirthday("2000-03-09", new Date(2026, 2, 7))).toBe(2);
            expect(getDaysUntilBirthday("2000-11-02", new Date(2026, 9, 31))).toBe(2);
        });
    });

    describe("parseBirthdayDate", () => {
        it.each(["2021-13-45", "2021-00-10", "not a date", "", null, undefined])("returns null for %s", (raw) => {
            expect(parseBirthdayDate(raw)).toBeNull();
        });

        it.each([
            "2021-02-29",
            "2021-02-30",
            "2021-02-31",
            "2021/02/31",
            "2021-04-31",
            "1900-02-29",
            "2021-02-31T00:00:00",
        ])("rejects the impossible date %s", (raw) => {
            expect(parseRawBirthdayDate(raw)).toBeNull();
            expect(parseBirthdayDate(raw)).toBeNull();
        });

        it("accepts February 29 in leap years", () => {
            expect(parseBirthdayDate("2000-02-29")).toEqual(new Date(2000, 1, 29));
            expect(parseBirthdayDate("2024-02-29")).toEqual(new Date(2024, 1, 29));
        });

        it("keeps years below 100", () => {
            expect(parseRawBirthdayDate("0050-01-01")).toEqual({ year: "0050", month: "01", day: "01" });
            const date = parseBirthdayDate("0050-01-01");
            expect([date?.getFullYear(), date?.getMonth(), date?.getDate()]).toEqual([50, 0, 1]);
            expect(calculateAge("0050-01-01", new Date(2026, 5, 1))).toBe(1976);
        });

        it.each(["2026-04-24T25:00:00", "2026-04-24T10:60:00", "2026-04-24T", "2026-04-24 foo", "2026-04-245"])(
            "rejects the invalid suffix in %s",
            (raw) => {
                expect(parseRawBirthdayDate(raw)).toBeNull();
                expect(parseBirthdayDate(raw)).toBeNull();
            },
        );

        it.each([
            "2026-04-24T00:00:00",
            "2026-04-24T23:59:59",
            "2026-04-24TH14:30:00",
            "2026-04-24 10:00",
            "2026/4/24T10:00:00",
        ])("accepts the valid time in %s", (raw) => {
            expect(parseBirthdayDate(raw)).toEqual(new Date(2026, 3, 24));
        });
    });

    describe("validateCelebrationPassword with custom 0809 passcode", () => {
        it("accepts custom password 0809", () => {
            const config = { password: "0809", passwordRequired: true };
            expect(getAllValidPasswords(config)).toContain("0809");
            expect(validateCelebrationPassword("0809", config)).toBe(true);
            expect(validateCelebrationPassword(" 0809 ", config)).toBe(true);
            expect(validateCelebrationPassword("1234", config)).toBe(false);
        });

        it("accepts 0809 when derived from birthday date August 9", () => {
            const config = { birthdayDate: "2000-08-09", passwordRequired: true };
            expect(validateCelebrationPassword("0809", config)).toBe(true);
        });
    });
});
