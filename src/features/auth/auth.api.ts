import { ApiError } from '@/lib/api/api-error';

import {
    authSessionSchema,
    type AuthSession,
} from './auth.schema';

export const authKeys = {
    all: ['auth'] as const,

    me: () => [...authKeys.all, 'me'] as const,
};

interface GetCurrentUserOptions {
    origin?: string;
    cookie?: string;
    signal?: AbortSignal;
}

export async function getCurrentUser({
    origin = '',
    cookie,
    signal,
}: GetCurrentUserOptions = {}): Promise<AuthSession | null> {
    const response = await fetch(`${origin}/api/v1/auth/me`, {
        credentials: 'include',

        cache: 'no-store',

        signal,

        headers: cookie
            ? {
                Cookie: cookie,
            }
            : undefined,
    });

    if (!response.ok) {
        const error = await ApiError.fromResponse(response);

        if (error.code === 'AUTH_REQUIRED') {
            return null;
        }

        throw error;
    }

    const data: unknown = await response.json();

    return authSessionSchema.parse(data);
}