'use client';

import { useQuery } from '@tanstack/react-query';

import {
    authKeys,
    getCurrentUser,
} from '@/features/auth/auth.api';

export function useAuthSession() {
    return useQuery({
        queryKey: authKeys.me(),

        queryFn: ({ signal }) =>
            getCurrentUser({ signal }),

        refetchOnMount: false,
    });
}