import { z } from 'zod';

export const recordingSchema = z.object({
    id: z.uuid(),

    title: z.string(),

    createdAt: z.iso.datetime(),
});

export const recordingsPageSchema = z.object({
    items: z.array(recordingSchema),

    nextCursor: z.string().min(1).max(500).nullable(),
});

export const recordingsFilterSchema = z.object({
    search: z.string().trim().max(100),

    cursor: z.string().min(1).max(500).nullable(),

    limit: z.number().int().min(1).max(50),
});

export type Recording = z.infer<
    typeof recordingSchema
>;

export type RecordingsPage = z.infer<
    typeof recordingsPageSchema
>;