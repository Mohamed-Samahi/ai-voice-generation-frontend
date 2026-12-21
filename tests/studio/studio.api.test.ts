import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    StudioApi,
    readProgressStream,
} from '@/features/studio/studio.api';

const token = 'a'.repeat(64);

const confirmationId =
    '5a3977fb-3df7-4f39-92bd-176060e1f156';

const session = {
    sessionId: 'session-1',
    sessionToken: token,
    audioRevision: 0,
    status: 'idle',
    currentStep: null,
    totalSentences: 0,
    completedSentences: 0,
    hasFinalAudio: false,
    failure: null,

    progress: {
        stage: 'idle',
        step: null,
        attempt: 0,
        sentenceNumber: null,
        totalSentences: 0,
        message: 'الجلسة جاهزة.',
    },

    createdAt: '2026-01-01T00:00:00.000Z',
    expiresAt: '2030-01-01T00:00:00.000Z',
};

afterEach(() => {
    vi.unstubAllGlobals();
});

async function setup() {
    const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(Response.json(session));

    vi.stubGlobal('fetch', fetchMock);

    const api = new StudioApi('user-1');

    const signal = new AbortController().signal;

    const result = await api.create({ title: '', hadeeth: 'نص عربي', text: '' }, signal);

    return {
        api,
        signal,
        result,
        fetchMock,
    };
}

describe('Studio API', () => {
    it('sends only narration fields to session creation, and options to preview', async () => {
        const { api, signal, fetchMock } = await setup();
        const parts = { title: 'الأمانة', hadeeth: 'مَنِ اسْتَعْمَلْنَاهُ', text: 'الشرح' };
        const input = { ...parts, deliveryStyle: 'auto' as const, requiredTagIds: [] };
        fetchMock.mockResolvedValueOnce(Response.json(session));
        await api.create(input, signal);
        expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual(parts);

        fetchMock.mockResolvedValueOnce(Response.json({
            confirmationId,
            title: 'تأكيد',
            sections: parts,
            counts: { words: 4, characters: 32, sentences: 3 },
            voice: { id: 'voice', name: null, settings: { stability: 0.5, similarity_boost: 0.8 } },
            deliveryStyle: { id: 'auto', label: 'تلقائي' },
            requiredTags: [],
            dictionary: { enabled: false, id: null },
            usageNotice: 'استخدام',
            actions: { confirm: 'تأكيد', cancel: 'إلغاء' },
        }));
        const preview = await api.preview(input, signal);
        expect(preview.sections).toEqual(parts);
        expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual(input);
    });

    it('keeps the workflow token out of the public model', async () => {
        const { result } = await setup();

        expect(result).not.toHaveProperty('sessionToken');
    });

    it('uses the workflow header for private requests', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            Response.json(session),
        );

        await api.current(signal);

        const [url, options] =
            fetchMock.mock.calls[1];

        expect(url).toBe('/api/v1/sessions/current');

        expect(url).not.toContain(token);

        expect(
            options.headers.get('X-Session-Token'),
        ).toBe(token);
    });

    it('dismisses previews without initiating generation', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            new Response(null, { status: 204 }),
        );

        await api.dismiss(confirmationId, signal);

        expect(fetchMock).toHaveBeenCalledTimes(2);

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/v1/sessions/current/preview',
            expect.objectContaining({
                method: 'DELETE',

                body: JSON.stringify({
                    confirmationId,
                }),
            }),
        );
    });

    it('submits only the supplied recovery identifier', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            Response.json({
                sessionId: 'session-1',
                status: 'reviewing',
                completedSentences: 7,
                hasFinalAudio: true,
            }),
        );

        await api.retry(confirmationId, true, signal);

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/v1/sessions/current/retry',
            expect.objectContaining({
                method: 'POST',

                body: JSON.stringify({
                    failureId: confirmationId,
                    usageChecked: true,
                }),
            }),
        );

        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('submits the exact reviewed audio revision', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            Response.json({
                sessionId: 'session-1',
                status: 'approved',
                audioRevision: 2,

                history: {
                    status: 'failed',
                    recordingId: null,
                    message: 'تعذّر حفظ التسجيل في السجل.',
                    canRetry: true,
                    retryAt: Date.now() + 3000,
                },
            }),
        );

        const result = await api.approve(
            2,
            undefined,
            signal,
        );

        expect(result.status).toBe('approved');

        expect(result.history.status).toBe('failed');

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/v1/sessions/current/approve',
            expect.objectContaining({
                method: 'POST',

                body: JSON.stringify({
                    audioRevision: 2,
                }),
            }),
        );
    });

    it('supports partial MP3 responses', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            new Response(new Uint8Array([1, 2, 3]), {
                status: 206,

                headers: {
                    'Content-Type': 'audio/mpeg',
                    'Content-Range': 'bytes 0-2/10',
                },
            }),
        );

        const response = await api.audio(
            signal,
            undefined,
            'bytes=0-2',
        );

        expect(response.status).toBe(206);

        expect(
            fetchMock.mock.calls[1][1].headers.get(
                'Range',
            ),
        ).toBe('bytes=0-2');
    });

    it('rejects an invalid audio range', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            new Response(null, {
                status: 416,

                headers: {
                    'Content-Range': 'bytes */10',
                },
            }),
        );

        await expect(
            api.audio(signal, undefined, 'bytes=99-'),
        ).rejects.toMatchObject({
            status: 416,
        });
    });

    it('parses fragmented SSE frames and ignores heartbeats', async () => {
        const event = {
            sessionId: 'session-1',
            status: 'processing',
            failure: null,

            progress: {
                stage: 'running',
                step: 'audio_generation',
                attempt: 1,
                sentenceNumber: 7,
                totalSentences: 10,
                message: 'جارٍ توليد الصوت.',
            },
        };

        const data = new TextEncoder().encode(
            `: heartbeat\n\nevent: progress\ndata: ${JSON.stringify(event)}\n\n`,
        );

        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(data.slice(0, 30));
                controller.enqueue(data.slice(30, 80));
                controller.enqueue(data.slice(80));
                controller.close();
            },
        });

        const callback = vi.fn();

        await readProgressStream(
            new Response(stream),
            callback,
        );

        expect(callback).toHaveBeenCalledTimes(1);

        expect(callback).toHaveBeenCalledWith(event);
    });

    it('binds workflow creation to the expected account', async () => {
        const { fetchMock } = await setup();

        const [, options] = fetchMock.mock.calls[0];

        expect(
            options.headers.get('X-Expected-User'),
        ).toBe('user-1');
    });

    it('recovers approval history using a read-only request', async () => {
        const { api, signal, fetchMock } = await setup();

        const history = {
            status: 'saved',
            recordingId: 'recording-1',
            canRetry: false,
            message: 'تم حفظ التسجيل في السجل بنجاح.',
        };

        fetchMock.mockResolvedValueOnce(
            Response.json({
                ...session,
                status: 'approved',
                audioRevision: 1,
                hasFinalAudio: true,
                history,
            }),
        );

        const result = await api.current(signal, true);

        expect(result.history).toEqual(history);

        const [url, options] = fetchMock.mock.calls[1];

        expect(url).toBe(
            '/api/v1/sessions/current?history=1',
        );

        expect(options.method).toBe('GET');

        expect(
            options.headers.get('X-Expected-User'),
        ).toBe('user-1');

        expect(
            options.headers.get('X-Session-Token'),
        ).toBe(token);

        expect(fetchMock).toHaveBeenCalledTimes(2);

        expect(result).not.toHaveProperty(
            'sessionToken',
        );
    });
});
