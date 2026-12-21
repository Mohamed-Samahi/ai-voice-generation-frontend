'use client';

import { useQuery } from '@tanstack/react-query';

import {
    getSettings,
    settingsKeys,
} from '@/features/settings/settings.api';

import { useAuthSession } from '@/hooks/auth/use-auth-session';

export function useSettings() {
    const { data: session } = useAuthSession();

    const userId = session?.user.id;

    return useQuery({
        queryKey: settingsKeys.current(userId ?? ''),

        queryFn: ({ signal }) =>
            getSettings({
                expectedUserId: userId ?? '',
                signal,
            }),

        enabled: Boolean(userId),

        refetchOnMount: false,
    });
}