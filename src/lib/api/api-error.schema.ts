import { z } from 'zod';

export const apiErrorSchema = z.object({
    code: z.string(),
    message: z.string().min(1),
    errors: z.unknown().optional(),
    failure: z.unknown().optional(),
});

export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;