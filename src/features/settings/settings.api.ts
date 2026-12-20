import { apiJson } from '@/lib/api/api-client';

import {
    settingsSchema,
    type Settings,
} from './settings.schema';

export const settingsKeys = {
    all: ['settings'] as const,

    current: (userId: string) =>
        [...settingsKeys.all, userId] as const,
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