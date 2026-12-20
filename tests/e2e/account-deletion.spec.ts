import { createServer } from 'node:http';

import { expect, test } from '@playwright/test';

import { settingsFixture } from '../fixtures/settings';

test('requires renewed authentication and fresh consent before deletion', async ({
    page,
    context,
}) => {
    const token = 'a'.repeat(64);

    let recentLogin = false;

    let deletionRequests = 0;

    const server = createServer((request, response) => {
        response.setHeader(
            'Content-Type',
            'application/json',
        );

        if (request.url === '/api/v1/auth/me') {
            response.end(
                JSON.stringify({
                    user: {
                        id: 'user-1',

                        name: 'محمد',

                        email: 'mohamed@example.com',

                        picture: null,
                    },

                    expiresAt: '2030-01-01T00:00:00.000Z',
                }),
            );

            return;
        }

        if (request.url === '/api/v1/settings') {
            response.end(JSON.stringify(settingsFixture));

            return;
        }

        if (
            request.method === 'DELETE' &&
            request.url === '/api/v1/settings/account'
        ) {
            deletionRequests++;

            if (
                request.headers['x-expected-user'] !== 'user-1' ||
                request.headers['x-app-request'] !== '1'
            ) {
                response.writeHead(403).end();

                return;
            }

            if (!recentLogin) {
                response.writeHead(403);

                response.end(
                    JSON.stringify({
                        code: 'REAUTH_REQUIRED',

                        message:
                            'يرجى تسجيل الدخول مجددًا لتأكيد حذف الحساب.',
                    }),
                );

                return;
            }

            response.setHeader(
                'Set-Cookie',
                'voice_session=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax',
            );

            response.writeHead(204).end();

            return;
        }

        response.writeHead(404).end();
    });

    await new Promise<void>((resolve) => {
        server.listen(43123, '127.0.0.1', resolve);
    });

    try {
        await page.route(
            'https://accounts.google.com/**',
            (route) => route.abort(),
        );

        await context.addCookies([
            {
                name: 'voice_session',

                value: token,

                url: 'http://localhost:3001',

                httpOnly: true,
            },
        ]);

        await page.goto('/settings');

        await expect(
            page.getByRole('heading', {
                name: 'ربط حساب Gemini',
            }),
        ).toBeVisible();

        await expect(
            page.getByRole('heading', {
                name: 'تفضيلات التسجيل',
            }),
        ).toBeVisible();

        await expect(
            page.getByRole('heading', {
                name: 'حذف الحساب',
                exact: true,
            }),
        ).toBeVisible();

        const openDeletion = page.getByRole('button', {
            name: 'حذف الحساب',
            exact: true,
        });

        await openDeletion.click();

        const dialog = page.getByRole('alertdialog');

        const confirm = dialog.getByRole('button', {
            name: 'حذف الحساب نهائيًا',
        });

        await expect(confirm).toBeDisabled();

        await dialog.getByRole('button', {
            name: 'إلغاء',
        }).click();

        expect(deletionRequests).toBe(0);

        await openDeletion.click();

        const consent = dialog.getByRole('checkbox');

        await consent.click();

        await expect(consent).toBeChecked();

        await expect(confirm).toBeEnabled();

        const responsePromise = page.waitForResponse(
            (response) =>
                new URL(response.url()).pathname ===
                '/api/v1/settings/account' &&
                response.request().method() === 'DELETE',
        );

        await confirm.click();

        const response = await responsePromise;

        expect(response.status()).toBe(403);

        expect(await response.json()).toMatchObject({
            code: 'REAUTH_REQUIRED',

            message:
                'يرجى تسجيل الدخول مجددًا لتأكيد حذف الحساب.',
        });

        expect(deletionRequests).toBe(1);

        await expect(dialog).toBeVisible();

        await expect(
            dialog.getByRole('alert'),
        ).toHaveText(
            'يرجى تسجيل الدخول مجددًا لتأكيد حذف الحساب.',
        );

        const reauthenticate = dialog.getByRole('link', {
            name: 'تسجيل الدخول مجددًا',
        });

        await expect(reauthenticate).toHaveAttribute(
            'href',
            '/sign-in',
        );

        await reauthenticate.click();

        await expect(page).toHaveURL(/\/sign-in$/);

        // Simulate a successful fresh Google login.
        recentLogin = true;

        await page.goto('/settings');

        expect(deletionRequests).toBe(1);

        await openDeletion.click();

        await expect(confirm).toBeDisabled();

        await dialog.getByRole('checkbox').click();

        await confirm.click();

        await expect(page).toHaveURL(/\/sign-in$/);

        expect(deletionRequests).toBe(2);

        await expect.poll(async () => {
            const cookies = await context.cookies();

            return cookies.some(
                (cookie) =>
                    cookie.name === 'voice_session',
            );
        }).toBe(false);
    } finally {
        await new Promise<void>((resolve) => {
            server.close(() => resolve());
        });
    }
});