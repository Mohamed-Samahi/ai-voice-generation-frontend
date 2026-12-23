import { createServer } from 'node:http';

import {
    expect,
    test,
} from '@playwright/test';

import {
    settingsFixture,
} from '../fixtures/settings';

test.use({
    viewport: {
        width: 390,
        height: 844,
    },

    trace: 'off',
});

test('corrects five words across two of eighteen sentences', async ({
    page,
    context,
}) => {
    const authToken = 'a'.repeat(64);

    const workflowToken = 'b'.repeat(64);

    const generationId =
        '5a3977fb-3df7-4f39-92bd-176060e1f156';

    const correctionId =
        '2fe3eb69-3561-48ee-b3aa-5d20323bc1d5';

    const settings = structuredClone(settingsFixture);

    settings.geminiApiKey = '********1234';

    settings.elevenLabsApiKey = '********5678';

    settings.selectedVoiceId = 'voice-1';

    settings.selectedVoiceName = 'صوت تجريبي';

    settings.onboarding = {
        geminiConfigured: true,
        elevenLabsConfigured: true,
        voiceSelected: true,
        dictionarySelected: false,
        readyForGeneration: true,
    };

    const server = createServer((request, response) => {
        response.setHeader(
            'Content-Type',
            'application/json',
        );

        if (
            !request.headers.cookie?.includes(
                `voice_session=${authToken}`,
            )
        ) {
            response.writeHead(401).end();
            return;
        }

        if (request.url === '/api/v1/auth/me') {
            response.end(
                JSON.stringify({
                    user: {
                        id: 'user-1',
                        name: 'محمد',
                        email: null,
                        picture: null,
                    },

                    expiresAt:
                        '2030-01-01T00:00:00.000Z',
                }),
            );

            return;
        }

        if (request.url === '/api/v1/settings') {
            response.end(JSON.stringify(settings));
            return;
        }

        response.writeHead(404).end();
    });

    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);

        server.listen(43123, '127.0.0.1', resolve);
    });

    const words = [
        'عَلَمٌ',
        'عِلْمٌ',
        'كِتَابٌ',
    ];

    const sentences = Array.from(
        { length: 18 },

        (_, index) => ({
            id: `s${index}`,

            index,

            originalText: `${words.join(' ')}.`,

            words: words.map((word, wordIndex) => {
                const start = words
                    .slice(0, wordIndex)
                    .reduce(
                        (total, item) =>
                            total + item.length + 1,
                        0,
                    );

                return {
                    id: `w${index * 3 + wordIndex}`,

                    index: wordIndex,

                    text: word,

                    start,

                    end: start + word.length,
                };
            }),
        }),
    );

    const script = sentences
        .map((sentence) => sentence.originalText)
        .join('\n');

    const selectedIds = [
        'w0',
        'w1',
        'w2',
        'w3',
        'w4',
    ];

    const selectedWords = sentences.flatMap(
        (sentence) =>
            sentence.words
                .filter((word) =>
                    selectedIds.includes(word.id),
                )
                .map((word) => ({
                    wordId: word.id,
                    text: word.text,
                    sentenceId: sentence.id,
                    sentenceNumber: sentence.index + 1,
                    wordIndex: word.index,
                })),
    );

    let revision = 0;

    let correctionPreviews = 0;

    let dismissals = 0;

    let proposals = 0;

    let applications = 0;

    let generationRequests = 0;

    function snapshot() {
        return {
            sessionId: 'session-1',

            status: revision ? 'reviewing' : 'idle',

            audioRevision: revision,

            currentStep: null,

            totalSentences: revision ? 18 : 0,

            completedSentences: revision ? 18 : 0,

            hasFinalAudio: revision > 0,

            failure: null,

            progress: {
                stage: revision ? 'completed' : 'idle',
                step: null,
                attempt: 0,
                sentenceNumber: null,
                totalSentences: revision ? 18 : 0,
                message: 'الجلسة جاهزة.',
            },

            createdAt: '2026-01-01T00:00:00.000Z',

            expiresAt: '2030-01-01T00:00:00.000Z',
        };
    }

    try {
        await context.addCookies([
            {
                name: 'voice_session',
                value: authToken,
                url: 'http://localhost:3001',
                httpOnly: true,
            },
        ]);

        await page.route(
            /\/api\/v1\/sessions$/,
            async (route) => {
                const url = new URL(
                    route.request().url(),
                );

                if (url.pathname === '/api/v1/sessions') {
                    await route.fulfill({
                        status: 201,

                        json: {
                            ...snapshot(),
                            sessionToken: workflowToken,
                        },
                    });

                    return;
                }

                await route.fallback();
            },
        );

        await page.route(
            /\/api\/v1\/sessions\/current(?:\/.*)?$/,
            async (route) => {
                const request = route.request();

                const url = new URL(request.url());

                const path = url.pathname.replace(
                    '/api/v1/sessions/current',
                    '',
                );

                const method = request.method();

                const body = request.postData()
                    ? request.postDataJSON()
                    : {};

                expect(
                    request.headers()['x-session-token'],
                ).toBe(workflowToken);

                if (path === '') {
                    await route.fulfill({
                        json: snapshot(),
                    });

                    return;
                }

                if (path === '/events') {
                    await route.fulfill({
                        status: 200,

                        contentType: 'text/event-stream',

                        body: ': heartbeat\n\n',
                    });

                    return;
                }

                if (path === '/preview') {
                    await route.fulfill({
                        json: {
                            sections: { title: '', hadeeth: script, text: '' },
                            confirmationId: generationId,

                            title: 'تأكيد توليد التسجيل الصوتي',

                            counts: {
                                words: 54,
                                characters: script.length,
                                sentences: 18,
                            },

                            voice: {
                                id: 'voice-1',
                                name: 'صوت تجريبي',
                                settings: settings.voiceSettings,
                            },

                            deliveryStyle: {
                                id: 'auto',
                                label: 'تلقائي',
                            },

                            requiredTags: [],

                            dictionary: {
                                enabled: false,
                                id: null,
                            },

                            usageNotice: 'سيتم احتساب الاستخدام.',

                            actions: {
                                confirm: 'بدء التوليد',
                                cancel: 'إلغاء',
                            },
                        },
                    });

                    return;
                }

                if(method==='GET' && path.startsWith('/audio')){
                    await route.fulfill({contentType:'audio/mpeg',body:Buffer.from('ID3')});
                    return;
                }
                if (path === '/script' || path === '/script/review') {
                    if(path==='/script/review') expect(body.scriptRevision).toBe(1);

                    await route.fulfill({
                        json: {
                            sessionId: 'session-1',
                            status: 'prepared',
                            scriptRevision:path==='/script'?1:2,
                            sentences:sentences.map((s,i)=>({...s,section:'hadeeth',taggedText:(i?'':'[calm] ')+s.originalText+'\n'})),
                        },
                    });

                    return;
                }

                if (
                    path === '/audio' &&
                    method === 'POST'
                ) {
                    generationRequests++;

                    revision = 1;

                    await route.fulfill({
                        json: {
                            sessionId: 'session-1',
                            status: 'reviewing',
                            completedSentences: 18,
                            hasFinalAudio: true,
                        },
                    });

                    return;
                }

                if (
                    path === '/corrections/preview' &&
                    method === 'DELETE'
                ) {
                    dismissals++;

                    expect(body.confirmationId).toBe(
                        correctionId,
                    );

                    await route.fulfill({
                        status: 204,
                    });

                    return;
                }

                if (
                    path === '/corrections/preview' &&
                    method === 'POST'
                ) {
                    correctionPreviews++;

                    expect(body.wordIds).toEqual(
                        selectedIds,
                    );

                    await route.fulfill({
                        json: {
                            confirmationId: correctionId,

                            audioRevision: 1,

                            title: 'تأكيد تصحيح النطق',

                            selectedWordCount: 5,

                            selectedWords,

                            affectedSentenceIds: ['s0', 's1'],

                            affectedSentenceNumbers: [1, 2],

                            affectedSentenceCount: 2,

                            totalSentences: 18,

                            unchangedSentenceCount: 16,

                            message:
                                'سيُعاد توليد جملتين فقط، وستبقى ١٦ جملة دون تغيير.',

                            dictionary: {
                                action: 'create',

                                requiresCreationConfirmation: true,

                                message: 'سيتم إنشاء قاموس نطق جديد.',

                                futureEffect:
                                    'قد تؤثر التصحيحات على التسجيلات المستقبلية.',
                            },

                            usageNotice:
                                'سيتم احتساب الاستخدام.',

                            actions: {
                                confirm: 'تصحيح وإعادة التوليد',
                                cancel: 'إلغاء',
                            },
                        },
                    });

                    return;
                }

                if (path === '/corrections/confirm') {
                    proposals++;

                    expect(body).toEqual({
                        confirmationId: correctionId,
                        audioRevision: 1,
                        allowDictionaryCreation: true,
                    });

                    await route.fulfill({
                        json: {
                            sessionId: 'session-1',

                            confirmationId: correctionId,

                            audioRevision: 1,

                            status: 'proposed',

                            selectedWordCount: 5,

                            pronunciationRuleCount: 3,

                            affectedSentenceIds: ['s0', 's1'],

                            unchangedSentenceCount: 16,

                            corrections: selectedWords.map(
                                (word, index) => ({
                                    wordId: word.wordId,

                                    sentenceId: word.sentenceId,

                                    originalWord: word.text,

                                    alias: 'عَلَمْ',

                                    type:
                                        index === 0
                                            ? 'contextual'
                                            : 'general',

                                    ...(index === 0 && {
                                        waqf: 'عَلَمْ',
                                        wasl: 'عَلَمٌ',
                                    }),
                                }),
                            ),

                            message:
                                'لم يتم تعديل التسجيل الحالي بعد.',
                        },
                    });

                    return;
                }

                if (path === '/corrections/apply') {
                    applications++;

                    expect(body).toEqual({
                        confirmationId: correctionId,
                        audioRevision: 1,
                        edits: [
                            { wordId: 'w0', waqf: 'عَلَمْ', wasl: 'Alamun' },
                            { wordId: 'w1', alias: 'Ilmun' },
                        ],
                    });

                    revision = 2;

                    await route.fulfill({
                        json: {
                            sessionId: 'session-1',

                            confirmationId: correctionId,

                            audioRevision: 2,

                            status: 'reviewing',

                            affectedSentenceIds: ['s0', 's1'],

                            regeneratedSentences: 2,

                            unchangedSentences: 16,

                            hasFinalAudio: true,

                            requiresApproval: true,

                            message: 'تم تصحيح النطق.',
                        },
                    });

                    return;
                }

                if (
                    path === '/approve' &&
                    method === 'POST'
                ) {
                    expect(body).toEqual({
                        audioRevision: 2,
                    });

                    await route.fulfill({
                        json: {
                            sessionId: 'session-1',

                            status: 'approved',

                            audioRevision: 2,

                            history: {
                                status: 'saved',

                                recordingId: 'recording-1',

                                message: 'تم حفظ التسجيل في السجل بنجاح.',

                                canRetry: false,
                            },
                        },
                    });

                    return;
                }

                await route.fulfill({
                    status: 404,

                    json: {
                        code: 'UNEXPECTED_REQUEST',
                        message: 'طلب غير متوقع.',
                    },
                });
            },
        );

        await page.goto('/studio');

        await page.locator('#narration-hadeeth').fill(script);

        await page.getByRole('button', {
            name: 'مراجعة التسجيل',
            exact: true,
        }).click();

        await page.getByRole('checkbox', { name: /راجعت الحديث/ }).check();

        await page.getByRole('button', {
            name: 'بدء التوليد',
            exact: true,
        }).click();

        await expect(page.locator('#review-hadeeth')).toBeVisible();
        expect(generationRequests).toBe(0);
        await page.getByRole('button',{name:'توليد التسجيل الصوتي'}).click();

        await expect(
            page.locator('[data-sentence-id]'),
        ).toHaveCount(18);

        await expect(page.locator('audio')).toHaveCount(19);
        const preservedPlayer = page.locator(
            '[data-sentence-id="s2"] audio',
        );

        await preservedPlayer.evaluate((element) => {
            element.setAttribute(
                'data-preserved-player',
                'true',
            );
        });

        for (const id of selectedIds) {
            await page.locator(
                `[data-word-id="${id}"]`,
            ).click();
        }

        await page.getByRole('button', {
            name: 'مراجعة التصحيحات',
        }).click();

        await expect(
            page.getByText(
                'سيُعاد توليد جملتين فقط، وستبقى ١٦ جملة دون تغيير.',
            ),
        ).toBeVisible();

        await expect(
            page.getByRole('button', {
                name: 'اقتراح تصحيحات النطق',
            }),
        ).toBeDisabled();

        await page.getByRole('button', {
            name: 'إلغاء',
            exact: true,
        }).click();

        await expect.poll(() => dismissals).toBe(1);

        expect(proposals).toBe(0);

        expect(applications).toBe(0);

        await expect(
            page.locator(
                '[data-word-id][aria-pressed="true"]',
            ),
        ).toHaveCount(5);

        await page.getByRole('button', {
            name: 'مراجعة التصحيحات',
        }).click();

        await page.locator('#dictionary-consent').click();

        await page.getByRole('button', {
            name: 'اقتراح تصحيحات النطق',
        }).click();

        await expect(
            page.getByText('نطق الوقف'),
        ).toBeVisible();

        await expect(
            page.getByText('نطق الوصل'),
        ).toBeVisible();

        expect(proposals).toBe(1);

        expect(applications).toBe(0);

        expect(generationRequests).toBe(1);

        const reviewed = page.locator('#proposal-reviewed');
        const alias = page.locator('#pronunciation-w1-alias');
        await reviewed.click();
        await alias.fill('');
        await expect(reviewed).not.toBeChecked();
        await expect(reviewed).toBeDisabled();
        await expect(alias).toHaveAttribute('aria-invalid', 'true');
        await alias.fill('Ilmun');
        await expect(page.locator('#pronunciation-w4-alias')).toHaveValue('Ilmun');
        await page.locator('#pronunciation-w0-wasl').fill('Alamun');
        await reviewed.click();
        expect(proposals).toBe(1);

        await page.getByRole('button', {
            name: 'تصحيح وإعادة التوليد',
            exact: true,
        }).evaluate((element) => {
            const button = element as HTMLButtonElement;

            button.click();
            button.click();
        });

        await expect(
            page.getByText(
                'تم تصحيح النطق.',
                { exact: true },
            ),
        ).toBeVisible();

        expect(applications).toBe(1);

        expect(correctionPreviews).toBe(2);

        expect(generationRequests).toBe(1);

        await expect(
            page.locator(
                '[data-word-id][aria-pressed="true"]',
            ),
        ).toHaveCount(0);

        await expect(preservedPlayer).toHaveAttribute(
            'data-preserved-player',
            'true',
        );

        await expect(
            page.getByRole('button', {
                name: 'اعتماد التسجيل',
                exact: true,
            }),
        ).toBeEnabled();

        await expect(
            page.getByRole('button', {
                name: 'تنزيل التسجيل MP3',
            }),
        ).toHaveCount(0);

        await page.getByRole('button', {
            name: 'اعتماد التسجيل',
            exact: true,
        }).click();

        await page.getByRole('button', {
            name: 'تأكيد الاعتماد',
            exact: true,
        }).click();

        await expect(
            page.getByText(
                'تم حفظ التسجيل في السجل بنجاح.',
                { exact: true },
            ),
        ).toBeVisible();

        await expect(
            page.getByRole('button', {
                name: 'تنزيل التسجيل MP3',
            }),
        ).toBeEnabled();

        await expect(
            page.locator('[data-word-id]'),
        ).toHaveCount(0);
    } finally {
        await new Promise<void>((resolve) => {
            server.close(() => resolve());
        });
    }
});
