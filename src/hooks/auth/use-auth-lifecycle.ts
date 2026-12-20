'use client';

import { useEffect } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import {
    AUTH_CHANNEL,
    clearAuthState,
    leaveAuthenticatedApp,
} from '@/features/auth/auth-session';

export function useAuthLifecycle(expiresAt: string) {
    const queryClient = useQueryClient();

    useEffect(() => {
        let disposed = false;

        let timer: ReturnType<typeof setTimeout>;

        const expiry = Date.parse(expiresAt);

        function expireSession() {
            if (disposed) {
                return;
            }

            disposed = true;

            leaveAuthenticatedApp(queryClient, false);
        }

        function scheduleExpiry() {
            clearTimeout(timer);

            const remaining = expiry - Date.now();

            if (remaining <= 0) {
                expireSession();

                return;
            }

            timer = setTimeout(
                scheduleExpiry,
                Math.min(remaining, 2_147_483_647),
            );
        }

        function handleVisibility() {
            if (document.visibilityState === 'visible') {
                scheduleExpiry();
            }
        }

        function handlePageShow(event: PageTransitionEvent) {
            if (event.persisted) {
                clearAuthState(queryClient);

                window.location.reload();
            }
        }

        const channel =
            typeof BroadcastChannel !== 'undefined'
                ? new BroadcastChannel(AUTH_CHANNEL)
                : null;

        if (channel) {
            channel.onmessage = (event) => {
                if (event.data === 'session-changed') {
                    clearAuthState(queryClient);

                    window.location.replace('/');
                }
            };
        }

        scheduleExpiry();

        window.addEventListener('auth:expired', expireSession);

        window.addEventListener('pageshow', handlePageShow);

        document.addEventListener(
            'visibilitychange',
            handleVisibility,
        );

        return () => {
            disposed = true;

            clearTimeout(timer);

            channel?.close();

            window.removeEventListener(
                'auth:expired',
                expireSession,
            );

            window.removeEventListener(
                'pageshow',
                handlePageShow,
            );

            document.removeEventListener(
                'visibilitychange',
                handleVisibility,
            );
        };
    }, [expiresAt, queryClient]);
}