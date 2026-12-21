import { createServer } from 'node:http';

import { expect, test } from '@playwright/test';

import { settingsFixture } from '../fixtures/settings';

test.describe.configure({
    mode: 'serial',
});

test('redirects anonymous users to Arabic sign-in', async ({
    page,
}) => {
    await page.route(
        'https://accounts.google.com/**',

        (route) => route.abort(),
    );

    await page.goto('/');

    await expect(page).toHaveURL(/\/sign-in$/);

    await expect(page.locator('html')).toHaveAttribute(
        'lang',
        'ar',
    );

    await expect(page.locator('html')).toHaveAttribute(
        'dir',
        'rtl',
    );

    await expect(
        page.getByRole('heading', {
            name: 'أنشئ تسجيلك الصوتي',
        }),
    ).toBeVisible();
});

test('hydrates authentication and settings without duplicate browser requests', async ({
    page,
    context,
}) => {
    let authRequests = 0;

    let settingsRequests = 0;

    const browserRequests: string[] = [];

    const token = 'a'.repeat(64);

    const server = createServer((request, response) => {
        if (
            request.headers.cookie !==
            `voice_session=${token}`
        ) {
            response.writeHead(401).end();

            return;
        }

        response.setHeader(
            'Content-Type',
            'application/json',
        );

        if (request.url === '/api/v1/auth/me') {
            authRequests++;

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

            return;
        }

        if (request.url === '/api/v1/settings') {
            settingsRequests++;

            response.end(
                JSON.stringify(settingsFixture),
            );

            return;
        }

        response.writeHead(404).end();
    });

    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);

        server.listen(43123, '127.0.0.1', resolve);
    });

    try {
        await context.addCookies([
            {
                name: 'voice_session',

                value: token,

                url: 'http://localhost:3001',

                httpOnly: true,
            },
        ]);

        page.on('request', (request) => {
            const url = request.url();

            if (
                url.includes('/api/v1/auth/me') ||
                url.includes('/api/v1/settings')
            ) {
                browserRequests.push(url);
            }
        });

        await page.goto('/setup');

        await expect(page).toHaveURL(/\/setup$/);

        await expect(
            page.getByText('مرحبًا محمد'),
        ).toBeVisible();

        await expect(
            page.getByRole('heading', {
                name: 'ربط حساب Gemini',
            }),
        ).toBeVisible();

        expect(authRequests).toBe(1);

        expect(settingsRequests).toBe(1);

        expect(browserRequests).toHaveLength(0);
    } finally {
        await new Promise<void>((resolve) => {
            server.close(() => resolve());
        });
    }
});