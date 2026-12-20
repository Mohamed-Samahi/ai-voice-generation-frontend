import { apiJson } from '@/lib/api/api-client';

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
    origin?: string;
    cookie?: string;
    signal?: AbortSignal;
}

export async function getSettings(
    options: GetSettingsOptions = {},
): Promise<Settings> {
    const data = await apiJson('/settings', options);

    return settingsSchema.parse(data);
}

export async function updateSettings(
    input: UpdateSettings,
): Promise<Settings> {
    const body = updateSettingsSchema.parse(input);

    const data = await apiJson('/settings', {
        method: 'PATCH',
        body,
        signal: AbortSignal.timeout(30_000),
    });

    return settingsSchema.parse(data);
}