import { z } from 'zod';

export const authUserSchema = z.object({
    id: z.string(),
    email: z.string().nullable(),
    name: z.string().nullable(),
    picture: z.string().nullable(),
});

export const authSessionSchema = z.object({
    user: authUserSchema,
    expiresAt: z.iso.datetime(),
});

export type AuthUser = z.infer<typeof authUserSchema>;

export type AuthSession = z.infer<typeof authSessionSchema>;