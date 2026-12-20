'use client';

import { useRef } from 'react';

import {
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';

import { loginWithGoogle } from '@/features/auth/auth.api';

import {
    clearAuthState,
    notifyAuthChange,
} from '@/features/auth/auth-session';

export function useGoogleLogin() {
    const queryClient = useQueryClient();

    const credentialRef = useRef<string | null>(null);

    const submittingRef = useRef(false);

    const mutation = useMutation({
        mutationKey: ['auth', 'google'],

        retry: false,

        gcTime: 0,

        networkMode: 'always',

        mutationFn: async () => {
            const credential = credentialRef.current;

            credentialRef.current = null;

            if (!credential) {
                throw new Error('Missing Google credential.');
            }

            return loginWithGoogle(credential);
        },

        onSuccess: () => {
            clearAuthState(queryClient);

            notifyAuthChange();

            window.location.replace('/');
        },

        onSettled: () => {
            credentialRef.current = null;

            submittingRef.current = false;
        },
    });

    function login(credential: string) {
        if (submittingRef.current) {
            return;
        }

        submittingRef.current = true;

        credentialRef.current = credential;

        mutation.mutate();
    }

    return {
        login,

        isPending: mutation.isPending,

        error: mutation.error,

        reset: mutation.reset,
    };
}