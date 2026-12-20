import {
    Suspense,
    type ReactNode,
} from 'react';

import { redirect } from 'next/navigation';

import {
    dehydrate,
    HydrationBoundary,
    QueryClient,
} from '@tanstack/react-query';

import { AppShell } from '@/components/layout/app-shell';

import { ConnectionError } from '@/components/shared/connection-error';

import {
    authKeys,
    getCurrentUser,
} from '@/features/auth/auth.api';

import {
    getSettings,
    settingsKeys,
} from '@/features/settings/settings.api';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

import { getServerRequest } from '@/lib/api/server-request';

interface AccountLayoutProps {
    children: ReactNode;
}

async function AccountBoundary({
    children,
}: AccountLayoutProps) {
    const request = await getServerRequest();

    if (!request.cookie) {
        redirect('/sign-in');
    }

    const queryClient = new QueryClient({
        defaultOptions: {
            queries: {
                retry: false,
                staleTime: 60_000,
            },
        },
    });

    let session;

    try {
        session = await queryClient.fetchQuery({
            queryKey: authKeys.me(),

            queryFn: () =>
                getCurrentUser({
                    ...request,

                    signal: AbortSignal.timeout(10_000),
                }),
        });

        if (session) {
            await queryClient.fetchQuery({
                queryKey: settingsKeys.current(
                    session.user.id,
                ),

                queryFn: () =>
                    getSettings({
                        ...request,

                        signal: AbortSignal.timeout(10_000),
                    }),
            });
        }
    } catch (error) {
        if (
            error instanceof ApiError &&
            (
                error.code === 'AUTH_REQUIRED' ||
                error.code === 'AUTH_EXPIRED'
            )
        ) {
            redirect('/sign-in');
        }

        return (
            <ConnectionError
                message={getErrorMessage(error)}
            />
        );
    }

    if (!session) {
        redirect('/sign-in');
    }

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <AppShell expiresAt={session.expiresAt}>
                {children}
            </AppShell>
        </HydrationBoundary>
    );
}

export default function AccountLayout({
    children,
}: AccountLayoutProps) {
    return (
        <Suspense
            fallback={
                <main
                    className="section-mint flex min-h-dvh items-center justify-center"
                    role="status"
                >
                    جارٍ تحميل التطبيق...
                </main>
            }
        >
            <AccountBoundary>
                {children}
            </AccountBoundary>
        </Suspense>
    );
}