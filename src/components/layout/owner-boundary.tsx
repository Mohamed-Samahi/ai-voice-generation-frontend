'use client';

import {
    useEffect,
    type ReactNode,
} from 'react';

import {
    useQueryClient,
} from '@tanstack/react-query';

import {
    useAuthSession,
} from '@/hooks/auth/use-auth-session';

import {
    clearAuthState,
} from '@/features/auth/auth-session';

interface OwnerBoundaryProps {
    userId: string;
    children: ReactNode;
}

export function OwnerBoundary({
    userId,
    children,
}: OwnerBoundaryProps) {
    const queryClient = useQueryClient();

    const { data: session } = useAuthSession();

    const mismatch =
        session !== undefined &&
        session?.user.id !== userId;

    useEffect(() => {
        if (!mismatch) {
            return;
        }

        clearAuthState(queryClient);

        window.location.reload();
    }, [mismatch, queryClient]);

    if (!session || mismatch) {
        return null;
    }

    return children;
}