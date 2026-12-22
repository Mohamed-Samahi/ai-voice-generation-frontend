'use client';

import { useQuery } from '@tanstack/react-query';

import {
    audioKeys,
    getVoices,
    getDictionaries,
    getDictionaryEntries,
} from '@/features/audio/audio.api';

import type { Settings } from '@/features/settings/settings.schema';

export function useVoices(
    userId: string,
    settings: Settings,
) {
    return useQuery({
        queryKey: audioKeys.voices(
            userId,
            settings.verification.elevenLabsVoicesReadAt,
        ),

        queryFn: ({ signal }) => getVoices(userId, signal),

        enabled: settings.onboarding.elevenLabsConfigured,

        staleTime: 5 * 60_000,
        gcTime: 300_000,
        retry: false,
    });
}

export function useDictionaries(
    userId: string,
    settings: Settings,
) {
    return useQuery({
        queryKey: audioKeys.dictionaries(
            userId,
            settings.verification.elevenLabsVoicesReadAt,
        ),

        queryFn: ({ signal }) => getDictionaries(userId, signal),

        enabled: settings.onboarding.elevenLabsConfigured,

        staleTime: 5 * 60_000,
        gcTime: 300_000,
        retry: false,
    });
}

export function useDictionaryEntries(
    userId: string,
    settings: Settings,
    word: string | undefined,
    enabled: boolean,
) {
    return useQuery({
        queryKey: audioKeys.entries(
            userId,
            settings.dictionaryId,
            settings.dictionaryVersionId,
            word,
        ),

        queryFn: ({ signal }) =>
            getDictionaryEntries(userId, word, signal),

        enabled: enabled && Boolean(settings.dictionaryId),

        staleTime: 60_000,
        gcTime: 0,
        retry: false,
    });
}
