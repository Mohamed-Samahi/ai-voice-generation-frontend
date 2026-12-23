'use client';
import {toast} from '@/components/ui/toast';

import {
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';

import {
    deleteAccount,
} from '@/features/settings/settings.api';

import {
    leaveAuthenticatedApp,
} from '@/features/auth/auth-session';

import { ApiError } from '@/lib/api/api-error';

export function useDeleteAccount(userId: string) {
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationKey: [
            'settings',
            userId,
            'delete-account',
        ],

        mutationFn: () => deleteAccount(userId),

        retry: false,

        gcTime: 0,

        networkMode: 'always',

        onError:()=>toast.error('تعذّر حذف الحساب',{description:'راجع سبب التعذّر في نافذة حذف الحساب.'}),
        onSuccess: () => {
            leaveAuthenticatedApp(queryClient);
        },
    });

    const reauthenticationRequired =
        mutation.error instanceof ApiError &&
        mutation.error.code === 'REAUTH_REQUIRED';

    return {
        remove: mutation.mutate,

        isPending: mutation.isPending,

        error: mutation.error,

        reset: mutation.reset,

        reauthenticationRequired,
    };
}