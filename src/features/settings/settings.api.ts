import {
    apiJson,
    apiRequest,
} from '@/lib/api/api-client';

import {
    settingsSchema,
    updateSettingsSchema,
    type Settings,
    type UpdateSettings,
} from './settings.schema';

export const settingsKeys = {
    all: ['settings'] as const,

    current: (userId: string) =>
        [...settingsKeys.all, userId] as const,

    update: (userId: string) =>
        [...settingsKeys.all, userId, 'update'] as const,
};

interface GetSettingsOptions {
    expectedUserId: string;
    origin?: string;
    cookie?: string;
    signal?: AbortSignal;
}

export async function getSettings(
    options: GetSettingsOptions,
): Promise<Settings> {
    const data = await apiJson('/settings', options);

    return settingsSchema.parse(data);
}

export async function updateSettings(
    userId: string,
    input: UpdateSettings,
): Promise<Settings> {
    const body = updateSettingsSchema.parse(input);

    const data = await apiJson('/settings', {
        method: 'PATCH',

        expectedUserId: userId,

        body,

        signal: AbortSignal.timeout(30_000),
    });

    return settingsSchema.parse(data);
}

export async function deleteAccount(
    userId: string,
): Promise<void> {
    const response = await apiRequest(
        '/settings/account',
        {
            method: 'DELETE',

            expectedUserId: userId,

            body: {
                confirmation: 'DELETE',
            },

            signal: AbortSignal.timeout(30_000),
        },
    );

    if (response.status !== 204) {
        throw new Error(
            'Unexpected account deletion response',
        );
    }
}