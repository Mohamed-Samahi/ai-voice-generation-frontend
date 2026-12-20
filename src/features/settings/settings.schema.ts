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

const voiceSettingsSchema = z.object({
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