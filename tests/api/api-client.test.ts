import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    apiJson,
    apiRequest,
} from '@/lib/api/api-client';

describe('API client', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('includes the required write protection header', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            Response.json({ success: true }),
        );

        vi.stubGlobal('fetch', fetchMock);

        await apiJson('/settings', {
            method: 'PATCH',

            body: {
                deliveryStyle: 'calm',
            },
        });

        const [url, options] = fetchMock.mock.calls[0];

        const headers = new Headers(options.headers);

        expect(url).toBe('/api/v1/settings');

        expect(headers.get('X-App-Request')).toBe('1');

        expect(headers.get('Content-Type')).toBe(
            'application/json',
        );

        expect(options.credentials).toBe('include');

        expect(options.cache).toBe('no-store');
    });

    it('does not add write headers to GET requests', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            Response.json({ status: 'ok' }),
        );

        vi.stubGlobal('fetch', fetchMock);

        await apiRequest('/health');

        const options = fetchMock.mock.calls[0][1];

        const headers = new Headers(options.headers);

        expect(headers.has('X-App-Request')).toBe(false);
    });

    it('preserves rate limit metadata and backend messages', async () => {
        const message = 'يرجى الانتظار قبل إعادة المحاولة.';

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                Response.json(
                    {
                        code: 'LOGIN_LIMIT',
                        message,
                    },
                    {
                        status: 429,

                        headers: {
                            'Retry-After': '30',
                        },
                    },
                ),
            ),
        );

        await expect(
            apiRequest('/auth/google', {
                method: 'POST',
            }),
        ).rejects.toMatchObject({
            code: 'LOGIN_LIMIT',
            status: 429,
            retryAfter: 30,
            message,
        });
    });

    it('supports empty responses', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                new Response(null, {
                    status: 204,
                }),
            ),
        );

        await expect(
            apiJson('/auth/logout', {
                method: 'POST',
            }),
        ).resolves.toBeUndefined();
    });
});