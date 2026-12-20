import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { getCurrentUser } from '@/features/auth/auth.api';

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
});