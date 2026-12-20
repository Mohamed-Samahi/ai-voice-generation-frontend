import { createServer } from 'node:http';

import { expect, test } from '@playwright/test';

test('renders Arabic RTL without duplicate browser requests', async ({
    page,
}) => {
    const browserRequests: string[] = [];

    page.on('request', (request) => {
        if (request.url().includes('/api/v1/auth/me')) {
            browserRequests.push(request.url());
        }
    });

    await page.goto('/');

    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    await expect(
        page.getByRole('heading', {
            name: 'أنشئ تسجيلك الصوتي',
        }),
    ).toBeVisible();

    await expect(page.getByText('غير مسجل الدخول')).toBeVisible();

    expect(browserRequests).toHaveLength(0);
});

test('loads authentication once on the server', async ({
    page,
    context,
}) => {
    let serverRequests = 0;

    const browserRequests: string[] = [];

    const server = createServer((request, response) => {
        if (request.url !== '/api/v1/auth/me') {
            response.writeHead(404).end();
            return;
        }

        serverRequests++;

        response.writeHead(200, {
            'Content-Type': 'application/json',
        });

        response.end(
            JSON.stringify({
                user: {
                    id: 'user-1',
                    name: 'محمد',
                    email: null,
                    picture: null,
                },

                expiresAt: '2030-01-01T00:00:00.000Z',
            }),
        );
    });

    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(43123, '127.0.0.1', resolve);
    });

    try {
        await context.addCookies([
            {
                name: 'voice_session',
                value: 'a'.repeat(64),
                url: 'http://localhost:3001',
                httpOnly: true,
            },
        ]);

        page.on('request', (request) => {
            if (request.url().includes('/api/v1/auth/me')) {
                browserRequests.push(request.url());
            }
        });

        await page.goto('/');

        await expect(page.getByText('مرحبًا محمد')).toBeVisible();

        expect(serverRequests).toBe(1);

        expect(browserRequests).toHaveLength(0);
    } finally {
        await new Promise<void>((resolve) => {
            server.close(() => resolve());
        });
    }
});