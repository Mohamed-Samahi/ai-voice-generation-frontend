import { z } from 'zod';

export const MAX_CORRECTION_WORDS = 100;

const wordIdSchema = z
    .string()
    .regex(/^w\d+$/)
    .max(20);

export const correctionSelectionSchema = z
    .array(wordIdSchema)
    .min(1)
    .max(MAX_CORRECTION_WORDS)
    .refine(
        (ids) => new Set(ids).size === ids.length,
    );

export const correctionReferenceSchema = z.strictObject({
    confirmationId: z.uuid(),

    audioRevision: z.number().int().positive(),
});

const pronunciation = z.string().trim().min(1).max(128);
const editSchema = z.union([
    z.strictObject({ wordId: wordIdSchema, alias: pronunciation }),
    z.strictObject({ wordId: wordIdSchema, waqf: pronunciation, wasl: pronunciation }),
]);

export const correctionApplicationSchema = correctionReferenceSchema.extend({
    edits: z.array(editSchema).min(1).max(MAX_CORRECTION_WORDS).optional(),
});

export type PronunciationEdit = z.infer<typeof editSchema>;
export type CorrectionApplication = z.infer<typeof correctionApplicationSchema>;

export const correctionConfirmationSchema =
    correctionReferenceSchema.extend({
        allowDictionaryCreation: z.boolean(),
    });

const selectedWordSchema = z.object({
    wordId: wordIdSchema,

    text: z.string(),

    sentenceId: z.string(),

    sentenceNumber: z.number().int().positive(),

    wordIndex: z.number().int().nonnegative(),
});

export const correctionPreviewSchema = z.object({
    confirmationId: z.uuid(),

    audioRevision: z.number().int().positive(),

    title: z.string(),

    selectedWordCount: z.number().int().positive(),

    selectedWords: z.array(selectedWordSchema),

    affectedSentenceIds: z.array(z.string()),

    affectedSentenceNumbers: z.array(
        z.number().int().positive(),
    ),

    affectedSentenceCount: z.number().int().positive(),

    totalSentences: z.number().int().positive(),

    unchangedSentenceCount: z.number().int().nonnegative(),

    message: z.string(),

    dictionary: z.object({
        action: z.enum(['create', 'update', 'session']),

        requiresCreationConfirmation: z.boolean(),

        message: z.string(),

        futureEffect: z.string(),
    }),

    usageNotice: z.string(),

    actions: z.object({
        confirm: z.string(),
        cancel: z.string(),
    }),
});

const correctionBaseSchema = z.object({
    wordId: wordIdSchema,

    sentenceId: z.string(),

    originalWord: z.string(),

    alias: z.string(),
});

export const pronunciationCorrectionSchema =
    z.discriminatedUnion('type', [
        correctionBaseSchema.extend({
            type: z.literal('general'),
        }),

        correctionBaseSchema.extend({
            type: z.literal('contextual'),

            waqf: z.string(),

            wasl: z.string(),
        }),
    ]);

export const correctionProposalSchema = z.object({
    sessionId: z.string(),

    confirmationId: z.uuid(),

    audioRevision: z.number().int().positive(),

    status: z.literal('proposed'),

    selectedWordCount: z.number().int().positive(),

    pronunciationRuleCount: z.number().int().nonnegative(),

    corrections: z.array(
        pronunciationCorrectionSchema,
    ).min(1),

    affectedSentenceIds: z.array(z.string()),

    unchangedSentenceCount: z.number().int().nonnegative(),

    message: z.string(),
});

export const appliedCorrectionSchema = z.object({
    sessionId: z.string(),

    confirmationId: z.uuid(),

    audioRevision: z.number().int().positive(),

    status: z.enum(['reviewing', 'approved']),

    affectedSentenceIds: z.array(z.string()).min(1),

    regeneratedSentences: z.number().int().positive(),

    unchangedSentences: z.number().int().nonnegative(),

    hasFinalAudio: z.literal(true),

    requiresApproval: z.boolean(),

    message: z.string(),
});

export type CorrectionPreview = z.infer<
    typeof correctionPreviewSchema
>;

export type CorrectionReference = z.infer<
    typeof correctionReferenceSchema
>;

export type CorrectionConfirmation = z.infer<
    typeof correctionConfirmationSchema
>;

export type CorrectionProposal = z.infer<
    typeof correctionProposalSchema
>;

export type PronunciationCorrection = z.infer<
    typeof pronunciationCorrectionSchema
>;

export type AppliedCorrection = z.infer<
    typeof appliedCorrectionSchema
>;

export interface CorrectionRound {
    preview: CorrectionPreview;

    proposal?: CorrectionProposal;

    allowDictionaryCreation?: boolean;
}
