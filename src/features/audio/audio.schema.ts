import { z } from 'zod';

export const voiceSchema = z.object({
    id: z.string(),
    name: z.string(),
    category: z.string().nullable(),
    previewUrl: z.string().nullable(),
});

export const voicesResponseSchema = z.object({
    total: z.number().int().nonnegative(),
    voices: z.array(voiceSchema),
});

export const dictionarySchema = z.object({
    id: z.string(),
    name: z.string(),
    versionId: z.string(),
    description: z.string().nullish(),
});

export const dictionariesResponseSchema = z.object({
    total: z.number().int().nonnegative(),
    dictionaries: z.array(dictionarySchema),
});

export const dictionaryEntrySchema =
    z.discriminatedUnion('type', [
        z.object({
            type: z.literal('alias'),
            text: z.string(),
            alias: z.string(),
        }),

        z.object({
            type: z.literal('phoneme'),
            text: z.string(),
            alphabet: z.string(),
            phoneme: z.string(),
        }),
    ]);

export const dictionaryEntriesSchema = z.object({
    dictionary: dictionarySchema
        .extend({
            permission: z.string().nullish(),
            totalRules: z.number().int().nonnegative(),
        })
        .nullable(),

    total: z.number().int().nonnegative(),

    entries: z.array(dictionaryEntrySchema),

    match: z
        .enum(['missing', 'existing', 'multiple'])
        .nullable(),
});

export const dictionaryMutationSchema = z.object({
    message: z.string(),

    dictionary: dictionarySchema.extend({
        recovered: z.boolean(),
        settingsRevision: z.number().int().nonnegative(),
    }),
});

export type Voice = z.infer<typeof voiceSchema>;

export type Dictionary = z.infer<typeof dictionarySchema>;

export type DictionaryEntry = z.infer<
    typeof dictionaryEntrySchema
>;

export type DictionaryEntries = z.infer<
    typeof dictionaryEntriesSchema
>;

export type DictionaryMutation = z.infer<
    typeof dictionaryMutationSchema
>;