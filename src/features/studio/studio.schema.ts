import { z } from 'zod';

import { deliveryStyleSchema } from '@/features/settings/settings.schema';

import {
    appliedCorrectionSchema,
    correctionProposalSchema,
} from '@/features/corrections/correction.schema';

export const sessionStatusSchema = z.enum([
    'idle',
    'processing',
    'prepared',
    'generated',
    'reviewing',
    'failed',
    'approved',
]);

export const workflowStepSchema = z.enum([
    'script_preparation',
    'audio_generation',
    'audio_merging',
    'pronunciation_correction',
    'dictionary_update',
    'audio_regeneration',
]);

export const workflowFailureSchema = z.object({
    id: z.uuid(),

    code: z.string(),

    recovery: z.enum(['auto', 'fix', 'review', 'stop']),

    step: workflowStepSchema,

    sentenceId: z.string().nullable(),

    message: z.string(),

    retryable: z.boolean(),

    retryAt: z.number().optional(),
});

export const progressSchema = z.object({
    stage: z.enum(['idle', 'running', 'waiting', 'completed', 'failed']),

    step: workflowStepSchema.nullable(),

    attempt: z.number().int().nonnegative(),

    sentenceNumber: z.number().int().nullable(),

    totalSentences: z.number().int().nonnegative(),

    message: z.string(),

    retryAt: z.number().optional(),
});

export const historySaveSchema = z.object({
    status: z.enum(['pending', 'saved', 'failed', 'removed']),

    recordingId: z.string().nullable(),

    message: z.string(),

    canRetry: z.boolean(),

    retryAt: z.number().optional(),
});

export const sessionSchema = z.object({
    sessionId: z.string(),

    audioRevision: z.number().int().nonnegative(),

    status: sessionStatusSchema,

    currentStep: workflowStepSchema.nullable(),

    totalSentences: z.number().int().nonnegative(),

    completedSentences: z.number().int().nonnegative(),

    hasFinalAudio: z.boolean(),

    history: historySaveSchema.optional(),

    failure: workflowFailureSchema.nullable(),

    progress: progressSchema,

    createdAt: z.iso.datetime(),

    expiresAt: z.iso.datetime(),
});

export const createdSessionSchema = sessionSchema.extend({
    sessionToken: z.string().regex(/^[a-f0-9]{64}$/),
});

export const progressEventSchema = z.object({
    sessionId: z.string(),

    status: sessionStatusSchema,

    progress: progressSchema,

    failure: workflowFailureSchema.nullable(),
});

export const scriptInputSchema = (limit: number) =>
    z
        .string()
        .max(limit, `الحد الأقصى للنص هو ${limit} حرفًا.`)
        .refine((text) => text.trim().length > 0, 'أدخل النص المراد تسجيله.')
        .refine((text) => /\p{Script=Arabic}/u.test(text), 'يجب أن يحتوي النص على كلمات عربية.');

const sectionSchema = z.object({
    title: z.string(),
    hadeeth: z.string().min(1),
    text: z.string(),
});

export type NarrationSections = z.infer<typeof sectionSchema>;

export function scriptLength({ title, hadeeth, text }: NarrationSections) {
    return [title, hadeeth, text].filter(Boolean).join('\n').length;
}

export function narrationInputSchema(limit: number) {
    const arabic = scriptInputSchema(limit).refine(
        (value) => /\p{L}/u.test(value),
        'أدخل كلمات عربية.',
    );
    const optional = z
        .string()
        .refine(
            (value) => !value || arabic.safeParse(value).success,
            'أدخل نصًا عربيًا أو اترك الحقل فارغًا.',
        );
    return z
        .object({
            title: optional,
            hadeeth: arabic,
            text: optional,
        })
        .refine((parts) => scriptLength(parts) <= limit, {
            message: 'تجاوز مجموع الحقول الحد المسموح به للتسجيل.',
        });
}

export type DraftSections = z.infer<typeof sectionSchema>;
export const generationInputSchema = sectionSchema.extend({
    deliveryStyle: deliveryStyleSchema,

    requiredTagIds: z.array(z.string()),
    voice: z
        .object({
            selectedVoiceId: z.string(),
            dictionaryId: z.string().nullable(),
            voiceSettings: z.object({ stability: z.number(), similarity_boost: z.number() }),
        })
        .optional(),
});

const narrationTagSchema = z.object({
    id: z.string(),
    label: z.string(),
});

export const generationPreviewSchema = z.object({
    sections: sectionSchema,
    confirmationId: z.uuid(),

    title: z.string(),

    counts: z.object({
        words: z.number().int().nonnegative(),
        characters: z.number().int().nonnegative(),
        sentences: z.number().int().nonnegative(),
    }),

    voice: z.object({
        id: z.string(),
        name: z.string().nullable(),

        settings: z.object({
            stability: z.number(),
            similarity_boost: z.number(),
        }),
    }),

    deliveryStyle: z.object({
        id: deliveryStyleSchema,
        label: z.string(),
    }),

    requiredTags: z.array(narrationTagSchema),

    dictionary: z.object({
        enabled: z.boolean(),
        id: z.string().nullable(),
    }),

    usageNotice: z.string(),

    actions: z.object({
        confirm: z.string(),
        cancel: z.string(),
    }),
});

export const scriptWordSchema = z.object({
    id: z.string(),
    text: z.string(),
    index: z.number().int().nonnegative(),
    start: z.number().int().nonnegative(),
    end: z.number().int().nonnegative(),
});

export const scriptSentenceSchema = z.object({
    section: z.enum(['title', 'hadeeth', 'text']).optional(),
    taggedText: z.string().optional(),
    id: z.string(),
    index: z.number().int().nonnegative(),
    originalText: z.string(),
    words: z.array(scriptWordSchema),
});

export const preparedScriptSchema = z.object({
    scriptRevision: z.number().int().positive().optional(),
    catalog: z.array(z.object({ id: z.string(), label: z.string() })).optional(),
    preparationNotice: z.string().optional(),
    sessionId: z.string(),
    status: sessionStatusSchema,
    sentences: z.array(scriptSentenceSchema).min(1),
});

export const generatedAudioSchema = z.object({
    sessionId: z.string(),
    status: sessionStatusSchema,
    completedSentences: z.number().int().nonnegative(),
    hasFinalAudio: z.boolean(),
});

export const approvalSchema = z.object({
    sessionId: z.string(),
    status: z.literal('approved'),
    audioRevision: z.number().int().positive(),
    history: historySaveSchema,
});

export const retryResultSchema = z.union([
    correctionProposalSchema,
    appliedCorrectionSchema,
    preparedScriptSchema,
    generatedAudioSchema,
]);

export type SessionStatus = z.infer<typeof sessionStatusSchema>;

export type WorkflowFailure = z.infer<typeof workflowFailureSchema>;

export type WorkflowProgress = z.infer<typeof progressSchema>;

export type WorkflowSession = z.infer<typeof sessionSchema>;

export type ProgressEvent = z.infer<typeof progressEventSchema>;

export type GenerationInput = z.infer<typeof generationInputSchema>;

export type GenerationPreview = z.infer<typeof generationPreviewSchema>;

export type ScriptWord = z.infer<typeof scriptWordSchema>;

export type ScriptSentence = z.infer<typeof scriptSentenceSchema>;

export type PreparedScript = z.infer<typeof preparedScriptSchema>;

export type Approval = z.infer<typeof approvalSchema>;

export const retakeSchema = preparedScriptSchema.extend({
    audioRevision: z.number().int().positive(),
});
