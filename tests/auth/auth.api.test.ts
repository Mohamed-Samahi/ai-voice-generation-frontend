import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    getCurrentUser,
    loginWithGoogle,
    logout,
} from '@/features/auth/auth.api';

describe('Authentication API', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('preserves the original Arabic backend error message', async () => {
        const message = 'انتهت جلسة تسجيل الدخول.';

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                Response.json(
                    {
                        code: 'AUTH_EXPIRED',
                        message,
                    },
                    { status: 401 },
                ),
            ),
        );

        await expect(getCurrentUser()).rejects.toMatchObject({
            status: 401,
            code: 'AUTH_EXPIRED',
            message,
        });
    });

    it('returns null for an unauthenticated user', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                Response.json(
                    {
                        code: 'AUTH_REQUIRED',
                        message: 'يرجى تسجيل الدخول.',
                    },
                    { status: 401 },
                ),
            ),
        );

        await expect(getCurrentUser()).resolves.toBeNull();
    });

    it('submits Google credentials to the authentication endpoint', async () => {
        const session = {
            user: {
                id: 'user-1',

                name: 'محمد',

                email: null,

                picture: null,
            },

            expiresAt: '2030-01-01T00:00:00.000Z',
        };

        const fetchMock = vi.fn().mockResolvedValue(
            Response.json(session),
        );

        vi.stubGlobal('fetch', fetchMock);

        const result = await loginWithGoogle(
            'mock-google-credential',
        );

        expect(result).toEqual(session);

        expect(fetchMock).toHaveBeenCalledOnce();

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/auth/google',

            expect.objectContaining({
                method: 'POST',

                body: JSON.stringify({
                    credential: 'mock-google-credential',
                }),

                credentials: 'include',
            }),
        );
    });

    it('revokes the current login session', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(null, {
                status: 204,
            }),
        );

        vi.stubGlobal('fetch', fetchMock);

        await logout('user-1');

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/auth/logout',

            expect.objectContaining({
                method: 'POST',

                credentials: 'include',
            }),
        );
    });
});