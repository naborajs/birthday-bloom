export type RelationshipType =
    | 'partner'
    | 'friend'
    | 'family'
    | 'sibling'
    | 'brother'
    | 'sister'
    | 'father'
    | 'mother'
    | 'grandfather'
    | 'grandmother'
    | 'uncle'
    | 'aunt'
    | 'cousin'
    | 'son'
    | 'daughter'
    | 'guardian'
    | 'colleague'
    | 'mentor';

export type GenderType = 'male' | 'female' | 'other';

const hasAnyWord = (text: string, words: readonly string[]): boolean =>
    words.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(text));

/**
 * Normalizes input string to a canonical RelationshipType archetype.
 */
export const normalizeRelationship = (raw?: unknown): RelationshipType => {
    if (!raw) return 'family';
    const rel = String(raw).toLowerCase().trim();
    if (!rel) return 'family';

    if (
        hasAnyWord(rel, [
            'partner',
            'love',
            'romantic',
            'girlfriend',
            'boyfriend',
            'wife',
            'husband',
            'soulmate',
            'crush',
            'gf',
            'bf',
        ])
    ) {
        return 'partner';
    }
    if (hasAnyWord(rel, ['friend', 'bestie', 'buddy', 'fun', 'energetic'])) {
        return 'friend';
    }
    if (hasAnyWord(rel, ['grandfather', 'grandpa'])) return 'grandfather';
    if (hasAnyWord(rel, ['grandmother', 'grandma'])) return 'grandmother';
    if (hasAnyWord(rel, ['brother'])) return 'brother';
    if (hasAnyWord(rel, ['sister'])) return 'sister';
    if (hasAnyWord(rel, ['father', 'dad'])) return 'father';
    if (hasAnyWord(rel, ['mother', 'mom'])) return 'mother';
    if (hasAnyWord(rel, ['uncle'])) return 'uncle';
    if (hasAnyWord(rel, ['aunt'])) return 'aunt';
    if (hasAnyWord(rel, ['cousin'])) return 'cousin';
    if (hasAnyWord(rel, ['son'])) return 'son';
    if (hasAnyWord(rel, ['daughter'])) return 'daughter';
    if (hasAnyWord(rel, ['guardian'])) return 'guardian';
    if (hasAnyWord(rel, ['sibling'])) return 'sibling';
    if (hasAnyWord(rel, ['colleague', 'work'])) return 'colleague';
    if (hasAnyWord(rel, ['mentor', 'teacher'])) return 'mentor';
    return 'family';
};

/**
 * Normalizes input string to a canonical GenderType.
 */
export const normalizeGender = (raw?: unknown): GenderType => {
    if (!raw) return 'other';
    const g = String(raw).toLowerCase().trim();
    if (!g) return 'other';
    if (hasAnyWord(g, ['female', 'girl', 'woman', 'she', 'her'])) {
        return 'female';
    }
    if (hasAnyWord(g, ['male', 'boy', 'man', 'he', 'him'])) {
        return 'male';
    }
    return 'other';
};
