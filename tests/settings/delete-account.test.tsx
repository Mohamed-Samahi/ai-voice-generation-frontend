import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    render,
    screen,
    waitFor,
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import {
    QueryClientProvider,
} from '@tanstack/react-query';

import {
    createQueryClient,
} from '@/lib/query/query-client';

import {
    DeleteAccount,
} from '@/features/settings/delete-account';

import {
    leaveAuthenticatedApp,
} from '@/features/auth/auth-session';

vi.mock('@/features/auth/auth-session', () => ({
    leaveAuthenticatedApp: vi.fn(),
}));

function setup() {
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    const queryClient = createQueryClient();

    render(
        <QueryClientProvider client={queryClient}>
            <DeleteAccount
                userId="user-1"
                name="محمد"
                email="mohamed@example.com"
            />
        </QueryClientProvider>,
    );

    return {
        user: userEvent.setup(),
        fetchMock,
        queryClient,
    };
}

afterEach(() => {
    vi.unstubAllGlobals();

    vi.clearAllMocks();
});

describe('Account deletion', () => {
    it('requires explicit consent before deletion', async () => {
        const { user, fetchMock } = setup();

        await user.click(
            screen.getByRole('button', {
                name: 'حذف الحساب',
            }),
        );

        expect(
            screen.getByRole('button', {
                name: 'حذف الحساب نهائيًا',
            }),
        ).toBeDisabled();

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('does not submit cancelled deletion', async () => {
        const { user, fetchMock } = setup();

        await user.click(
            screen.getByRole('button', {
                name: 'حذف الحساب',
            }),
        );

        await user.click(
            screen.getByRole('checkbox'),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'إلغاء',
            }),
        );

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('preserves the backend reauthentication message', async () => {
        const { user, fetchMock } = setup();

        const message =
            'يرجى تسجيل الدخول مجددًا لتأكيد حذف الحساب.';

        fetchMock.mockResolvedValueOnce(
            Response.json(
                {
                    code: 'REAUTH_REQUIRED',
                    message,
                },
                {
                    status: 403,
                },
            ),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'حذف الحساب',
            }),
        );

        await user.click(
            screen.getByRole('checkbox'),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'حذف الحساب نهائيًا',
            }),
        );

        expect(
            await screen.findByText(message),
        ).toBeInTheDocument();

        expect(
            screen.getByRole('link', {
                name: 'تسجيل الدخول مجددًا',
            }),
        ).toHaveAttribute('href', '/sign-in');

        expect(fetchMock).toHaveBeenCalledTimes(1);

        expect(
            leaveAuthenticatedApp,
        ).not.toHaveBeenCalled();
    });

    it('clears authenticated state after successful deletion', async () => {
        const {
            user,
            fetchMock,
            queryClient,
        } = setup();

        fetchMock.mockResolvedValueOnce(
            new Response(null, {
                status: 204,
            }),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'حذف الحساب',
            }),
        );

        await user.click(
            screen.getByRole('checkbox'),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'حذف الحساب نهائيًا',
            }),
        );

        await waitFor(() => {
            expect(
                leaveAuthenticatedApp,
            ).toHaveBeenCalledWith(queryClient);
        });

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/settings/account',
            expect.objectContaining({
                method: 'DELETE',

                body: JSON.stringify({
                    confirmation: 'DELETE',
                }),
            }),
        );

        expect(
            fetchMock.mock.calls[0][1].headers.get(
                'X-Expected-User',
            ),
        ).toBe('user-1');

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});