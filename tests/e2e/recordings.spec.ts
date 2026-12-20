import { createServer } from 'node:http';

import { execFileSync } from 'node:child_process';

import {
    expect,
    test,
} from '@playwright/test';

import { settingsFixture } from '../fixtures/settings';

const firstId =
    '6bf46e34-a56b-49e2-a7e4-650a742598ac';

const secondId =
    '933a92c6-5529-4490-804b-dc14e06c02d1';

const firstToken = 'a'.repeat(64);

const secondToken = 'b'.repeat(64);

test('isolates history, plays, seeks, downloads and removes recordings', async ({
    browser,
    page,
    context,
}) => {
    test.setTimeout(90_000);

    const audio = execFileSync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=44100:cl=mono',
        '-t',
        '3',
        '-f',
        'mp3',
        'pipe:1',
    ]);

    let removed = false;

    let audioRequests = 0;

    let downloadRequests = 0;

    let deletions = 0;

    let generationRequests = 0;

    let firstPageRequests = 0;

    const server = createServer((request, response) => {
        const url = new URL(
            request.url ?? '/',
            'http://localhost',
        );

        const cookie = request.headers.cookie ?? '';

        const first = cookie.includes(firstToken);

        const second = cookie.includes(secondToken);

        function json(
            data: unknown,
            status = 200,
        ) {
            response.writeHead(status, {
                'Content-Type': 'application/json',
            });

            response.end(JSON.stringify(data));
        }

        if (!first && !second) {
            json({
                code: 'AUTH_REQUIRED',
                message: 'يرجى تسجيل الدخول.',
            }, 401);

            return;
        }

        if (url.pathname === '/api/v1/auth/me') {
            json({
                user: {
                    id: first ? 'user-1' : 'user-2',

                    name: first ? 'محمد' : 'أحمد',

                    email: null,

                    picture: null,
                },

                expiresAt: '2030-01-01T00:00:00.000Z',
            });

            return;
        }

        if (url.pathname === '/api/v1/settings') {
            json(settingsFixture);

            return;
        }

        if (url.pathname === '/api/v1/recordings') {
            const search =
                url.searchParams.get('search') ?? '';

            if (first && !search) {
                firstPageRequests++;
            }

            const items = first
                ? [
                    {
                        id: firstId,
                        title: 'فضل الصدقة',
                        createdAt: '2026-01-01T00:00:00.000Z',
                    },
                    {
                        id: secondId,
                        title: 'تسجيل غير متاح',
                        createdAt: '2026-01-02T00:00:00.000Z',
                    },
                ]
                : [
                    {
                        id: '1c348a5f-2ca1-45fc-a04f-bbf5b4840221',
                        title: 'تسجيل أحمد الخاص',
                        createdAt: '2026-01-01T00:00:00.000Z',
                    },
                ];

            json({
                items: items.filter(
                    (item) =>
                        item.title.includes(search) &&
                        !(removed && item.id === firstId),
                ),

                nextCursor: null,
            });

            return;
        }

        if (
            url.pathname.startsWith('/api/v1/sessions')
        ) {
            generationRequests++;

            json({}, 400);

            return;
        }

        if (
            first &&
            url.pathname ===
            `/api/v1/recordings/${secondId}/audio`
        ) {
            json({
                code: 'HISTORY_ITEM_MISSING',

                message: 'التسجيل غير متاح لدى مزود الخدمة.',
            }, 410);

            return;
        }

        if (
            first &&
            !removed &&
            url.pathname ===
            `/api/v1/recordings/${firstId}/audio`
        ) {
            audioRequests++;

            response.writeHead(200, {
                'Content-Type': 'audio/mpeg',
                'Content-Length': audio.length,
            });

            response.end(audio);

            return;
        }

        if (
            first &&
            !removed &&
            url.pathname ===
            `/api/v1/recordings/${firstId}/download`
        ) {
            downloadRequests++;

            response.writeHead(200, {
                'Content-Type': 'audio/mpeg',
                'Content-Length': audio.length,
            });

            response.end(audio);

            return;
        }

        if (
            first &&
            request.method === 'DELETE' &&
            url.pathname ===
            `/api/v1/recordings/${firstId}`
        ) {
            if (request.headers['x-app-request'] !== '1') {
                json({}, 403);

                return;
            }

            deletions++;

            removed = true;

            response.writeHead(204).end();

            return;
        }

        json({
            code: 'RECORDING_NOT_FOUND',
            message: 'التسجيل غير موجود.',
        }, 404);
    });

    await new Promise<void>((resolve) => {
        server.listen(43123, '127.0.0.1', resolve);
    });

    const otherContext = await browser.newContext({
        baseURL: 'http://localhost:3001',

        viewport: {
            width: 390,
            height: 844,
        },
    });

    try {
        await page.setViewportSize({
            width: 390,
            height: 844,
        });

        await context.addCookies([
            {
                name: 'voice_session',
                value: firstToken,
                url: 'http://localhost:3001',
                httpOnly: true,
            },
        ]);

        await otherContext.addCookies([
            {
                name: 'voice_session',
                value: secondToken,
                url: 'http://localhost:3001',
                httpOnly: true,
            },
        ]);

        const otherPage = await otherContext.newPage();

        await page.goto('/recordings');

        await expect(
            page.getByText('فضل الصدقة'),
        ).toBeVisible();

        expect(firstPageRequests).toBe(1);

        expect(audioRequests).toBe(0);

        expect(downloadRequests).toBe(0);

        await otherPage.goto('/recordings');

        await expect(
            otherPage.getByText('تسجيل أحمد الخاص'),
        ).toBeVisible();

        await expect(
            otherPage.getByText('فضل الصدقة'),
        ).toHaveCount(0);

        await expect(
            page.getByText('تسجيل أحمد الخاص'),
        ).toHaveCount(0);

        await page.getByRole('textbox').fill('الصدقة');

        await page.getByRole('button', {
            name: 'بحث',
            exact: true,
        }).click();

        await expect(
            page.getByText('تسجيل غير متاح'),
        ).toHaveCount(0);

        await page.getByRole('button', {
            name: 'استماع',
        }).click();

        const player = page.locator('audio');

        await expect(player).toBeVisible();

        await expect.poll(
            () => player.evaluate(
                (element: HTMLAudioElement) =>
                    element.readyState,
            ),
        ).toBeGreaterThanOrEqual(1);

        await player.evaluate(
            (element: HTMLAudioElement) => {
                element.currentTime = 1;
            },
        );

        await expect.poll(
            () => player.evaluate(
                (element: HTMLAudioElement) =>
                    element.currentTime,
            ),
        ).toBeGreaterThan(0.5);

        expect(audioRequests).toBe(1);

        await page.getByRole('button', {
            name: 'تنزيل',
            exact: true,
        }).click();

        const downloadPromise =
            page.waitForEvent('download');

        await page.getByRole('link', {
            name: 'حفظ الملف MP3',
        }).click();

        const download = await downloadPromise;

        expect(download.suggestedFilename()).toMatch(
            /\.mp3$/,
        );

        expect(downloadRequests).toBe(1);

        await page.getByRole('button', {
            name: 'مسح البحث',
        }).click();

        const missing = page.getByRole('article', {
            name: 'تسجيل غير متاح',
        });

        await missing.getByRole('button', {
            name: 'استماع',
        }).click();

        await expect(
            page.getByText(
                'التسجيل غير متاح لدى مزود الخدمة.',
            ),
        ).toBeVisible();

        expect(generationRequests).toBe(0);

        await page.getByRole('button', {
            name: 'إزالة فضل الصدقة من السجل',
        }).click();

        await page.getByRole('button', {
            name: 'إلغاء',
        }).click();

        expect(deletions).toBe(0);

        await page.getByRole('button', {
            name: 'إزالة فضل الصدقة من السجل',
        }).click();

        await page.getByRole('button', {
            name: 'إزالة من السجل',
            exact: true,
        }).click();

        await expect(
            page.getByText('فضل الصدقة'),
        ).toHaveCount(0);

        expect(deletions).toBe(1);

        await page.reload();

        await expect(
            page.getByText('تسجيل غير متاح'),
        ).toBeVisible();

        await expect(
            page.getByText('فضل الصدقة'),
        ).toHaveCount(0);

        await expect(
            otherPage.getByText('تسجيل أحمد الخاص'),
        ).toBeVisible();

        expect(generationRequests).toBe(0);
    } finally {
        await otherContext.close();

        await new Promise<void>((resolve) => {
            server.close(() => resolve());
        });
    }
});