import {
    apiJson,
    apiRequest,
} from '@/lib/api/api-client';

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

export async function getCurrentUser(
    options: GetCurrentUserOptions = {},
): Promise<AuthSession | null> {
    try {
        const data = await apiJson('/auth/me', options);

        return authSessionSchema.parse(data);
    } catch (error) {
        if (
            error instanceof ApiError &&
            error.code === 'AUTH_REQUIRED'
        ) {
            return null;
        }

        throw error;
    }
}

export async function loginWithGoogle(
    credential: string,
): Promise<AuthSession> {
    const data = await apiJson('/auth/google', {
        method: 'POST',

        body: {
            credential,
        },

        signal: AbortSignal.timeout(15_000),
    });

    return authSessionSchema.parse(data);
}

export async function logout(
    userId: string,
): Promise<void> {
    await apiRequest('/auth/logout', {
        method: 'POST',

        expectedUserId: userId,

        signal: AbortSignal.timeout(10_000),
    });
}

export async function checkApiHealth(): Promise<void> {
    await apiRequest('/health', {
        signal: AbortSignal.timeout(8_000),
    });
}