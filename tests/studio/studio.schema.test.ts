import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    scriptInputSchema,
    preparedScriptSchema,
    workflowFailureSchema,
} from '@/features/studio/studio.schema';

describe('Studio validation', () => {
    it('preserves Arabic text and tashkeel exactly', () => {
        const text =
            'عَلَمٌ عَلَمٌ عِلْمٌ.\n\nعُلِمَ الْخَبَرُ؟';

        const result = scriptInputSchema(10_000).parse(
            text,
        );

        expect(result).toBe(text);
    });

    it('rejects blank scripts', () => {
        expect(
            scriptInputSchema(100).safeParse('    ')
                .success,
        ).toBe(false);
    });

    it('rejects scripts without Arabic text', () => {
        expect(
            scriptInputSchema(100).safeParse(
                'English script',
            ).success,
        ).toBe(false);
    });

    it('respects the configured script limit', () => {
        expect(
            scriptInputSchema(3).safeParse('السلام')
                .success,
        ).toBe(false);
    });

    it('removes delivery tags from the review model', () => {
        const result = preparedScriptSchema.parse({
            sessionId: 'session-1',

            status: 'prepared',

            generatedScript: '[serious] عَلَمٌ',

            sentences: [
                {
                    id: 's0',
                    index: 0,
                    originalText: 'عَلَمٌ',

                    words: [
                        {
                            id: 'w0',
                            text: 'عَلَمٌ',
                            index: 0,
                            start: 0,
                            end: 6,
                        },
                    ],
                },
            ],
        });

        expect(result).not.toHaveProperty(
            'generatedScript',
        );

        expect(
            result.sentences[0].originalText,
        ).toBe('عَلَمٌ');
    });

    it('accepts a manual provider usage review checkpoint', () => {
        const result =
            workflowFailureSchema.safeParse({
                id: '5a3977fb-3df7-4f39-92bd-176060e1f156',

                code: 'PROVIDER_TIMEOUT',

                recovery: 'review',

                step: 'audio_generation',

                sentenceId: 's6',

                message: 'يرجى مراجعة استخدام الرصيد.',

                retryable: false,
            });

        expect(result.success).toBe(true);
    });
});