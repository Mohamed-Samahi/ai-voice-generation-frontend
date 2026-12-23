'use client';

import {
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';

import { toast } from '@/components/ui/toast';

import { logout } from '@/features/auth/auth.api';

import { leaveAuthenticatedApp } from '@/features/auth/auth-session';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

export function useLogout(userId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationKey: ['auth', 'logout'],

        mutationFn: () => logout(userId),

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

            toast.error('تعذّر تسجيل الخروج',{description:getErrorMessage(error)});
        },
    });
}