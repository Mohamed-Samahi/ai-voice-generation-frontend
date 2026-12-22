import { apiJson } from '@/lib/api/api-client';

import {
    voicesResponseSchema,
    dictionariesResponseSchema,
    dictionaryEntriesSchema,
    dictionaryMutationSchema,
} from './audio.schema';

export const audioKeys = {
    all: ['audio'] as const,

    owner: (userId: string) =>
        [...audioKeys.all, userId] as const,

    voices: (userId: string, verification: string | null) =>
        [
            ...audioKeys.owner(userId),
            'voices',
            verification,
        ] as const,

    dictionaries: (
        userId: string,
        verification: string | null,
    ) =>
        [
            ...audioKeys.owner(userId),
            'dictionaries',
            verification,
        ] as const,

    entries: (
        userId: string,
        dictionaryId: string | null,
        versionId: string | null,
        word?: string,
    ) =>
        [
            ...audioKeys.owner(userId),
            'entries',
            dictionaryId,
            versionId,
            word ?? null,
        ] as const,
};

export async function getVoices(
    userId: string,
    signal?: AbortSignal,
    server?: { origin: string; cookie?: string },
) {
    const data = await apiJson('/audio/voices', {
        ...server,
        expectedUserId: userId,
        signal,
    });

    return voicesResponseSchema.parse(data);
}

export async function getDictionaries(
    userId: string,
    signal?: AbortSignal,
    server?: { origin: string; cookie?: string },
) {
    const data = await apiJson('/audio/dictionaries', {
        ...server,
        expectedUserId: userId,
        signal,
    });

    return dictionariesResponseSchema.parse(data);
}

export async function getDictionaryEntries(
    userId: string,
    word?: string,
    signal?: AbortSignal,
) {
    const query =
        word === undefined
            ? ''
            : `?${new URLSearchParams({ word })}`;

    const data = await apiJson(
        `/audio/dictionaries/current/entries${query}`,
        {
            expectedUserId: userId,
            signal,
        },
    );

    return dictionaryEntriesSchema.parse(data);
}

export async function createDictionary(
    userId: string,
    settingsRevision: number,
) {
    const data = await apiJson('/audio/dictionaries', {
        method: 'POST',

        expectedUserId: userId,

        body: {
            confirmation: 'CREATE_DICTIONARY',
            settingsRevision,
        },

        signal: AbortSignal.timeout(45_000),
    });

    return dictionaryMutationSchema.parse(data);
}

export async function recoverDictionary(
    userId: string,
    settingsRevision: number,
) {
    const data = await apiJson(
        '/audio/dictionaries/recover',
        {
            method: 'POST',

            expectedUserId: userId,

            body: {
                settingsRevision,
            },

            signal: AbortSignal.timeout(45_000),
        },
    );

    return dictionaryMutationSchema.parse(data);
}
