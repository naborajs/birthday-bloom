import { describe, expect, it } from 'vitest';
import { normalizeGender, normalizeRelationship } from '@/features/core/store/relationshipUtils';
import { getHighlySpecificLetter } from '@/features/core/store/SuperPersonalizedLogic';

describe('normalizeRelationship', () => {
    it('classifies grandfather and grandmother distinctly from father and mother', () => {
        expect(normalizeRelationship('grandfather')).toBe('grandfather');
        expect(normalizeRelationship('Grandfather')).toBe('grandfather');
        expect(normalizeRelationship('grandpa')).toBe('grandfather');
        expect(normalizeRelationship('grandmother')).toBe('grandmother');
        expect(normalizeRelationship('Grandmother')).toBe('grandmother');
        expect(normalizeRelationship('grandma')).toBe('grandmother');
        expect(normalizeRelationship('father')).toBe('father');
        expect(normalizeRelationship('dad')).toBe('father');
        expect(normalizeRelationship('mother')).toBe('mother');
        expect(normalizeRelationship('mom')).toBe('mother');
    });

    it('does not misclassify unrelated substrings such as moment', () => {
        expect(normalizeRelationship('moment')).toBe('family');
        expect(normalizeRelationship('teacher')).toBe('mentor');
        expect(normalizeRelationship('best friend')).toBe('friend');
        expect(normalizeRelationship('')).toBe('family');
        expect(normalizeRelationship(undefined)).toBe('family');
    });
});

describe('normalizeGender', () => {
    it('keeps other and non-gendered words as other', () => {
        expect(normalizeGender('other')).toBe('other');
        expect(normalizeGender('Other')).toBe('other');
        expect(normalizeGender('human')).toBe('other');
        expect(normalizeGender('teacher')).toBe('other');
        expect(normalizeGender('their')).toBe('other');
        expect(normalizeGender('')).toBe('other');
        expect(normalizeGender(undefined)).toBe('other');
    });

    it('normalizes explicit female and male terms and pronouns', () => {
        expect(normalizeGender('female')).toBe('female');
        expect(normalizeGender('woman')).toBe('female');
        expect(normalizeGender('she/her')).toBe('female');
        expect(normalizeGender('male')).toBe('male');
        expect(normalizeGender('man')).toBe('male');
        expect(normalizeGender('he/him')).toBe('male');
    });
});

describe('getHighlySpecificLetter', () => {
    it('routes friend + other to friendly rather than romantic', () => {
        const femaleLetter = getHighlySpecificLetter('Alex', 'friend', 'female', [], 'en', 'Sam');
        const maleLetter = getHighlySpecificLetter('Alex', 'friend', 'male', [], 'en', 'Sam');
        const otherLetter = getHighlySpecificLetter('Alex', 'friend', 'other', [], 'en', 'Sam');

        expect(femaleLetter).toContain('Best Friend');
        expect(maleLetter).toContain('Absolute Legend');
        expect(otherLetter).toContain('Alex');
        expect(otherLetter).toContain('Best Friend');
        expect(otherLetter).not.toContain('Radiant Soul');
        expect(otherLetter).toBe(femaleLetter);
    });
});
