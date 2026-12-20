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

export async function getVoices(signal?: AbortSignal) {
    const data = await apiJson('/audio/voices', {
        signal,
    });

    return voicesResponseSchema.parse(data);
}

export async function getDictionaries(
    signal?: AbortSignal,
) {
    const data = await apiJson('/audio/dictionaries', {
        signal,
    });

    return dictionariesResponseSchema.parse(data);
}

export async function getDictionaryEntries(
    word?: string,
    signal?: AbortSignal,
) {
    const query =
        word === undefined
            ? ''
            : `?${new URLSearchParams({ word })}`;

    const data = await apiJson(
        `/audio/dictionaries/current/entries${query}`,
        { signal },
    );

    return dictionaryEntriesSchema.parse(data);
}

export async function createDictionary(
    settingsRevision: number,
) {
    const data = await apiJson('/audio/dictionaries', {
        method: 'POST',

        body: {
            confirmation: 'CREATE_DICTIONARY',
            settingsRevision,
        },

        signal: AbortSignal.timeout(45_000),
    });

    return dictionaryMutationSchema.parse(data);
}

export async function recoverDictionary(
    settingsRevision: number,
) {
    const data = await apiJson(
        '/audio/dictionaries/recover',
        {
            method: 'POST',

            body: {
                settingsRevision,
            },

            signal: AbortSignal.timeout(45_000),
        },
    );

    return dictionaryMutationSchema.parse(data);
}