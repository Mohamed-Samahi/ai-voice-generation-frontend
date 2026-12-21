import 'server-only';

import type { ReactNode } from 'react';

import { redirect } from 'next/navigation';

import {
    getServerSession,
} from '@/lib/api/server-request';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

import {
    ConnectionError,
} from '@/components/shared/connection-error';

import {
    OwnerBoundary,
} from './owner-boundary';

interface ProtectedPageProps {
    children: ReactNode;
}

export async function ProtectedPage({
    children,
}: ProtectedPageProps) {
    let session;

    try {
        session = await getServerSession();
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
        <OwnerBoundary userId={session.user.id}>
            {children}
        </OwnerBoundary>
    );
}