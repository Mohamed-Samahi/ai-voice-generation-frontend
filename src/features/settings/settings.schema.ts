import { z } from 'zod';

export const deliveryStyleSchema = z.enum([
    'auto',
    'calm',
    'balanced',
    'emotional',
    'energetic',
]);

const narrationTagSchema = z.object({
    id: z.string(),
    label: z.string(),
});

const personalTagSchema = narrationTagSchema.extend({
    requiredByDefault: z.boolean(),
});

const voiceSettingsSchema = z.strictObject({
    stability: z.number().min(0).max(1),

    similarity_boost: z.number().min(0).max(1),
});

const onboardingSchema = z.object({
    geminiConfigured: z.boolean(),

    elevenLabsConfigured: z.boolean(),

    voiceSelected: z.boolean(),

    dictionarySelected: z.boolean(),

    readyForGeneration: z.boolean(),
});

const verificationSchema = z.object({
    geminiModelReadAt: z.iso.datetime().nullable(),

    elevenLabsVoicesReadAt: z.iso.datetime().nullable(),
});

const maskedKeySchema = z
    .string()
    .regex(/^\*{8}.{4}$/)
    .nullable();

export const settingsSchema = z.object({
    geminiApiKey: maskedKeySchema,

    elevenLabsApiKey: maskedKeySchema,

    selectedVoiceId: z.string().nullable(),

    selectedVoiceName: z.string().nullable(),

    dictionaryId: z.string().nullable(),

    dictionaryVersionId: z.string().nullable(),

    dictionaryCreationPending: z.boolean(),

    settingsRevision: z.number().int().nonnegative(),

    voiceSettings: voiceSettingsSchema,

    deliveryStyle: deliveryStyleSchema,

    deliveryStyles: z.array(
        z.object({
            id: deliveryStyleSchema,
            label: z.string(),
        }),
    ),

    builtInTags: z.array(narrationTagSchema),

    personalTags: z.array(personalTagSchema),

    onboarding: onboardingSchema,

    verification: verificationSchema,

    createdAt: z.iso.datetime(),

    updatedAt: z.iso.datetime(),
});

export type Settings = z.infer<typeof settingsSchema>;

export type DeliveryStyle = z.infer<
    typeof deliveryStyleSchema
>;

export type PersonalTag = z.infer<
    typeof personalTagSchema
>;

export type VoiceSettings = z.infer<
    typeof voiceSettingsSchema
>;

export const providerSchema = z.enum([
    'geminiApiKey',
    'elevenLabsApiKey',
]);

export const tagChangeSchema = z.discriminatedUnion(
    'action',
    [
        z.strictObject({
            action: z.literal('add'),
            label: z.string().min(1).max(64),
            requiredByDefault: z.boolean(),
        }),

        z.strictObject({
            action: z.literal('update'),
            id: z.uuid(),
            label: z.string().min(1).max(64).optional(),
            requiredByDefault: z.boolean().optional(),
        }),

        z.strictObject({
            action: z.literal('remove'),
            id: z.uuid(),
        }),
    ],
);

export const updateSettingsSchema = z
    .strictObject({
        geminiApiKey: z.string().nullable().optional(),

        elevenLabsApiKey: z.string().nullable().optional(),

        selectedVoiceId: z.string().nullable().optional(),

        dictionaryId: z.string().nullable().optional(),

        voiceSettings: voiceSettingsSchema
            .partial()
            .optional(),

        deliveryStyle: deliveryStyleSchema.optional(),

        tagChange: tagChangeSchema.optional(),
    })
    .refine((value) => Object.keys(value).length > 0);

export type Provider = z.infer<typeof providerSchema>;

export type TagChange = z.infer<typeof tagChangeSchema>;

export type UpdateSettings = z.infer<
    typeof updateSettingsSchema
>;