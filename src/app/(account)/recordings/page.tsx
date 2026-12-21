import type { Metadata } from 'next';

import { redirect } from 'next/navigation';

import {
    dehydrate,
    HydrationBoundary,
} from '@tanstack/react-query';

import {
    getServerRequest,
    getServerSession,
} from '@/lib/api/server-request';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

import {
    createQueryClient,
} from '@/lib/query/query-client';

import {
    recordingsOptions,
} from '@/features/recordings/recordings.api';

import {
    RecordingsList,
} from '@/features/recordings/recordings-list';

import {
    OwnerBoundary,
} from '@/components/layout/owner-boundary';

export const metadata: Metadata = {
    title: 'التسجيلات',
};

export default async function RecordingsPage() {
    const request = await getServerRequest();

    const session = await getServerSession().catch(
        (error: unknown) => {
            if (
                error instanceof ApiError &&
                (
                    error.code === 'AUTH_REQUIRED' ||
                    error.code === 'AUTH_EXPIRED'
                )
            ) {
                return null;
            }

            throw error;
        },
    );

    if (!session) {
        redirect('/sign-in');
    }

    const userId = session.user.id;

    const queryClient = createQueryClient();

    try {
        await queryClient.fetchInfiniteQuery(
            recordingsOptions(
                userId,
                '',
                request,
            ),
        );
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
            <section className="section-content">
                <h1 className="heading-section">
                    التسجيلات
                </h1>

                <div className="app-panel flex flex-col items-start gap-4 bg-white">
                    <p
                        role="alert"
                        className="text-destructive"
                    >
                        {getErrorMessage(error)}
                    </p>

                    <a
                        href="/recordings"
                        className="text-primary-700 inline-flex min-h-11 items-center font-semibold underline"
                        title="إعادة تحميل التسجيلات"
                    >
                        إعادة المحاولة
                    </a>
                </div>
            </section>
        );
    }

    return (
        <OwnerBoundary userId={userId}>
            <HydrationBoundary
                state={dehydrate(queryClient)}
            >
                <RecordingsList
                    key={userId}
                    userId={userId}
                />
            </HydrationBoundary>
        </OwnerBoundary>
    );
}