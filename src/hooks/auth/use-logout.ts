'use client';

import {
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';

import { toast } from 'sonner';

import { logout } from '@/features/auth/auth.api';

import { leaveAuthenticatedApp } from '@/features/auth/auth-session';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

export function useLogout() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: ['auth', 'logout'],

        mutationFn: logout,

        retry: false,

        networkMode: 'always',

        onSuccess: () => {
            leaveAuthenticatedApp(queryClient);
        },

        onError: (error) => {
            if (
                error instanceof ApiError &&
                error.status === 401
            ) {
                leaveAuthenticatedApp(queryClient);

                return;
            }

            toast.error(getErrorMessage(error));
        },
    });
}