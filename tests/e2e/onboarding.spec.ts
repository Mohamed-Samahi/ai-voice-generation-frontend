import { createServer } from 'node:http';

import { expect, test } from '@playwright/test';

import { settingsFixture } from '../fixtures/settings';

import type { Settings, UpdateSettings } from '../../src/features/settings/settings.schema';

test.use({
    viewport: {
        width: 390,
        height: 844,
    },
});

for (const skip of [false, true]) {
    test(
        skip
            ? 'finishes setup with neither selection'
            : 'saves voice and dictionary together in one request',
        async ({ page, context }) => {
            const token = 'b'.repeat(64);

            const settings: Settings = structuredClone(settingsFixture);

            const providerRequests: string[] = [];

            let settingsWrites = 0;

            const server = createServer(async (request, response) => {
                response.setHeader('Content-Type', 'application/json');

                function send(data: unknown, status = 200) {
                    response.writeHead(status);
                    response.end(JSON.stringify(data));
                }

                if (!request.headers.cookie?.includes(`voice_session=${token}`)) {
                    send(
                        {
                            code: 'AUTH_REQUIRED',
                            message: 'يرجى تسجيل الدخول.',
                        },
                        401,
                    );

                    return;
                }

                if (request.url === '/api/v1/auth/me') {
                    send({
                        user: {
                            id: 'user-1',
                            name: 'محمد',
                            email: null,
                            picture: null,
                        },
                        expiresAt: '2030-01-01T00:00:00.000Z',
                    });

                    return;
                }

                if (request.url === '/api/v1/settings' && request.method === 'GET') {
                    send(settings);
                    return;
                }

                if (request.url === '/api/v1/settings' && request.method === 'PATCH') {
                    settingsWrites++;

                    let body = '';

                    for await (const chunk of request) {
                        body += chunk.toString();
                    }

                    const input = JSON.parse(body) as UpdateSettings;

                    if (input.geminiApiKey) {
                        if (input.geminiApiKey === 'invalid-gemini-test-key') {
                            send(
                                {
                                    code: 'GEMINI_KEY_INVALID',
                                    message: 'مفتاح Gemini غير صالح.',
                                },
                                422,
                            );

                            return;
                        }

                        settings.geminiApiKey = '********1234';

                        settings.onboarding.geminiConfigured = true;

                        settings.verification.geminiModelReadAt = new Date().toISOString();
                    }

                    if (input.elevenLabsApiKey) {
                        settings.elevenLabsApiKey = '********5678';

                        settings.onboarding.elevenLabsConfigured = true;

                        settings.verification.elevenLabsVoicesReadAt = new Date().toISOString();
                    }

                    if (input.dictionaryId) {
                        settings.dictionaryId = input.dictionaryId;
                        settings.onboarding.dictionarySelected = true;
                    }
                    if (input.selectedVoiceId) {
                        settings.selectedVoiceId = input.selectedVoiceId;

                        settings.selectedVoiceName = 'صوت تجريبي';

                        settings.onboarding.voiceSelected = true;
                    }

                    settings.onboarding.readyForGeneration =
                        settings.onboarding.geminiConfigured &&
                        settings.onboarding.elevenLabsConfigured &&
                        settings.onboarding.voiceSelected;

                    settings.settingsRevision++;

                    send(settings);

                    return;
                }

                if (request.url?.startsWith('/api/v1/audio/')) {
                    providerRequests.push(request.url);
                }

                if (request.url === '/api/v1/audio/voices') {
                    send({
                        total: 1,
                        voices: [
                            {
                                id: 'voice-1',
                                name: 'صوت تجريبي',
                                category: null,
                                previewUrl: null,
                            },
                        ],
                    });

                    return;
                }

                if (request.url === '/api/v1/audio/dictionaries') {
                    send({
                        total: 1,
                        dictionaries: [{ id: 'dict-1', name: 'قاموسي', versionId: 'v1' }],
                    });

                    return;
                }

                send({}, 404);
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

                await page.goto('/setup');

                await expect(
                    page.getByRole('heading', {
                        name: 'ربط حساب Gemini',
                    }),
                ).toBeVisible();

                expect([...new Set(providerRequests)].sort()).toEqual([]);
                const progress = page.getByRole('progressbar');
                expect(Number(await progress.getAttribute('aria-valuenow'))).toBeGreaterThan(30);

                await page.locator('#geminiApiKey').fill('invalid-gemini-test-key');

                await page
                    .getByRole('button', {
                        name: 'التحقق والحفظ',
                    })
                    .click();

                await expect(page.getByText('مفتاح Gemini غير صالح.')).toBeVisible();

                await expect(page.locator('#geminiApiKey')).toHaveValue('');

                await page.locator('#geminiApiKey').fill('fake-gemini-key-1234');

                await page
                    .getByRole('button', {
                        name: 'التحقق والحفظ',
                    })
                    .click();

                await expect(
                    page.getByRole('heading', {
                        name: 'ربط حساب ElevenLabs',
                    }),
                ).toBeVisible();

                await page.reload();

                await expect(
                    page.getByRole('heading', {
                        name: 'ربط حساب ElevenLabs',
                    }),
                ).toBeVisible();

                await page.locator('#elevenLabsApiKey').fill('fake-elevenlabs-key-5678');

                await page
                    .getByRole('button', {
                        name: 'التحقق والحفظ',
                    })
                    .click();

                await expect(
                    page.getByRole('heading', {
                        name: 'اختيار الصوت',
                    }),
                ).toBeVisible();

                await expect
                    .poll(() => [...new Set(providerRequests)].sort())
                    .toEqual(['/api/v1/audio/dictionaries', '/api/v1/audio/voices']);
                await expect(page.getByRole('button', { name: 'عرض الأصوات' })).toHaveCount(0);

                await expect(page.getByRole('button', { name: 'إنشاء قاموس جديد' })).toHaveCount(0);
                await expect(page.getByRole('button', { name: 'تغيير المفتاح' })).toHaveCount(0);
                if (!skip) {
                    await page.locator('#selected-voice').click();
                    await page.getByRole('option', { name: 'صوت تجريبي' }).click();
                    await page.locator('#selected-dictionary').click();
                    await page.getByRole('option', { name: 'قاموسي' }).click();
                }
                expect(settingsWrites).toBe(3);
                await page.getByRole('button', { name: 'متابعة إلى الاستوديو' }).click();
                await expect(page).toHaveURL(/\/studio$/);

                if (skip) {
                    await expect(
                        page.getByRole('link', { name: 'اختيار الصوت في الإعدادات' }),
                    ).toBeVisible();
                    expect(settingsWrites).toBe(3);
                    await page.goto('/');
                    await expect(page).toHaveURL(/\/studio$/);
                    return;
                }
                expect(settings.dictionaryId).toBe('dict-1');
                await expect(page.getByText('صوت تجريبي')).toBeVisible();

                await expect(
                    page.getByRole('textbox', {
                        name: 'الحديث الأصلي',
                    }),
                ).toBeVisible();

                await expect(
                    page.getByRole('button', {
                        name: 'مراجعة التسجيل',
                    }),
                ).toBeDisabled();

                expect([...new Set(providerRequests)].sort()).toEqual([
                    '/api/v1/audio/dictionaries',
                    '/api/v1/audio/voices',
                ]);

                expect(settingsWrites).toBe(4);

                await page.goto('/');

                await expect(page).toHaveURL(/\/studio$/);

                expect(
                    providerRequests.every((path) =>
                        ['/api/v1/audio/voices', '/api/v1/audio/dictionaries'].includes(path),
                    ),
                ).toBe(true);

                const overflow = await page.evaluate(
                    () => document.documentElement.scrollWidth > window.innerWidth,
                );

                expect(overflow).toBe(false);
            } finally {
                await new Promise<void>((resolve) => {
                    server.close(() => resolve());
                });
            }
        },
    );
}
