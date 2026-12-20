import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    correctionSelectionSchema,
    correctionConfirmationSchema,
    pronunciationCorrectionSchema,
    appliedCorrectionSchema,
} from '@/features/corrections/correction.schema';

const confirmationId =
    '5a3977fb-3df7-4f39-92bd-176060e1f156';

describe('Correction contracts', () => {
    it('accepts separate occurrences of repeated words', () => {
        expect(
            correctionSelectionSchema.parse([
                'w0',
                'w1',
                'w2',
            ]),
        ).toEqual(['w0', 'w1', 'w2']);
    });

    it('rejects duplicate word identifiers', () => {
        expect(
            correctionSelectionSchema.safeParse([
                'w1',
                'w1',
            ]).success,
        ).toBe(false);
    });

    it('rejects empty selections', () => {
        expect(
            correctionSelectionSchema.safeParse([])
                .success,
        ).toBe(false);
    });

    it('rejects more than 100 selected words', () => {
        const ids = Array.from(
            { length: 101 },
            (_, index) => `w${index}`,
        );

        expect(
            correctionSelectionSchema.safeParse(ids)
                .success,
        ).toBe(false);
    });

    it('rejects zero audio revisions', () => {
        expect(
            correctionConfirmationSchema.safeParse({
                confirmationId,
                audioRevision: 0,
                allowDictionaryCreation: true,
            }).success,
        ).toBe(false);
    });

    it('rejects client-supplied pronunciation instructions', () => {
        expect(
            correctionConfirmationSchema.safeParse({
                confirmationId,
                audioRevision: 1,
                allowDictionaryCreation: true,
                alias: 'unauthorized alias',
            }).success,
        ).toBe(false);
    });

    it('supports waqf and wasl pronunciation variants', () => {
        const result =
            pronunciationCorrectionSchema.parse({
                wordId: 'w2',
                sentenceId: 's0',
                originalWord: 'الْعَرَقُ',
                alias: 'الْعَرَقْ',
                type: 'contextual',
                waqf: 'الْعَرَقْ',
                wasl: 'الْعَرَقُ',
            });

        expect(result.type).toBe('contextual');

        if (result.type === 'contextual') {
            expect(result.waqf).toBe('الْعَرَقْ');

            expect(result.wasl).toBe('الْعَرَقُ');
        }
    });

    it('accepts selective regeneration results', () => {
        const result = appliedCorrectionSchema.parse({
            sessionId: 'session-1',
            confirmationId,
            audioRevision: 2,
            status: 'reviewing',
            affectedSentenceIds: ['s2', 's7'],
            regeneratedSentences: 2,
            unchangedSentences: 16,
            hasFinalAudio: true,
            requiresApproval: true,
            message: 'تم تصحيح النطق.',
        });

        expect(result.regeneratedSentences).toBe(2);

        expect(result.unchangedSentences).toBe(16);

        expect(result.requiresApproval).toBe(true);
    });
});