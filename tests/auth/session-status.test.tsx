import {
    dehydrate,
    HydrationBoundary,
    QueryClientProvider,
} from '@tanstack/react-query';

import {
    render,
    screen,
} from '@testing-library/react';

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { createQueryClient } from '@/lib/query/query-client';

import { authKeys } from '@/features/auth/auth.api';

import { SessionStatus } from '@/features/auth/session-status';

describe('SessionStatus', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('uses hydrated authentication data without duplicate requests', () => {
        const fetchMock = vi.fn();

        vi.stubGlobal('fetch', fetchMock);

        const serverClient = createQueryClient();

        const browserClient = createQueryClient();

        serverClient.setQueryData(authKeys.me(), {
            user: {
                id: 'user-1',
                name: 'محمد',
                email: null,
                picture: null,
            },

            expiresAt: '2030-01-01T00:00:00.000Z',
        });

        render(
            <QueryClientProvider client={browserClient}>
                <HydrationBoundary state={dehydrate(serverClient)}>
                    <SessionStatus />
                </HydrationBoundary>
            </QueryClientProvider>,
        );

        expect(screen.getByText('مرحبًا محمد')).toBeInTheDocument();

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('renders a signed-out session without requesting it again', () => {
        const fetchMock = vi.fn();

        vi.stubGlobal('fetch', fetchMock);

        const queryClient = createQueryClient();

        queryClient.setQueryData(authKeys.me(), null);

        render(
            <QueryClientProvider client={queryClient}>
                <SessionStatus />
            </QueryClientProvider>,
        );

        expect(
            screen.getByText('غير مسجل الدخول'),
        ).toBeInTheDocument();

        expect(fetchMock).not.toHaveBeenCalled();
    });
});