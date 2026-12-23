import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    StudioApi,
} from '@/features/studio/studio.api';

const confirmationId =
    '5a3977fb-3df7-4f39-92bd-176060e1f156';

const token = 'a'.repeat(64);

const session = {
    sessionId: 'session-1',
    sessionToken: token,
    status: 'idle',
    audioRevision: 0,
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

const applied = {
    sessionId: 'session-1',
    confirmationId,
    audioRevision: 2,
    status: 'reviewing',
    affectedSentenceIds: ['s0', 's1'],
    regeneratedSentences: 2,
    unchangedSentences: 16,
    hasFinalAudio: true,
    requiresApproval: true,
    message: 'تم تصحيح النطق.',
};

async function setup() {
    const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(Response.json(session));

    vi.stubGlobal('fetch', fetchMock);

    const api = new StudioApi('user-1');

    const signal = new AbortController().signal;

    await api.create({ title: '', hadeeth: 'عَلَمٌ عِلْمٌ.', text: '' }, signal);

    return {
        api,
        signal,
        fetchMock,
    };
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('Correction API', () => {
    it('sends reviewed pronunciations only on apply', async () => {
        const { api, signal, fetchMock } = await setup();
        fetchMock.mockResolvedValueOnce(Response.json(applied));
        const edits = [
            { wordId: 'w0', alias: 'عَلَمْ' },
            { wordId: 'w1', waqf: 'Ilm', wasl: 'Ilmun' },
        ];
        await api.applyCorrection({ confirmationId, audioRevision: 1, edits }, signal);
        expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
            confirmationId, audioRevision: 1, edits,
        });
    });

    it('deduplicates word IDs before sending preview', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            Response.json(
                {
                    code: 'CORRECTION_SELECTION_INVALID',
                    message: 'اختيار غير صالح.',
                },
                { status: 422 },
            ),
        );

        await expect(
            api.previewCorrection(
                ['w0', 'w0', 'w1'],
                signal,
            ),
        ).rejects.toThrow('اختيار غير صالح.');

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/v1/sessions/current/corrections/preview',
            expect.objectContaining({
                method: 'POST',

                body: JSON.stringify({
                    wordIds: ['w0', 'w1'],
                }),
            }),
        );
    });

    it('dismisses a correction using its confirmation ID', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            new Response(null, { status: 204 }),
        );

        await api.dismissCorrection(
            confirmationId,
            signal,
        );

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/v1/sessions/current/corrections/preview',
            expect.objectContaining({
                method: 'DELETE',

                body: JSON.stringify({
                    confirmationId,
                }),
            }),
        );

        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('submits dictionary consent explicitly', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            Response.json(
                {
                    code: 'DICTIONARY_CREATION_CONFIRMATION',
                    message: 'يلزم تأكيد إنشاء القاموس.',
                },
                { status: 409 },
            ),
        );

        await expect(
            api.confirmCorrection(
                {
                    confirmationId,
                    audioRevision: 1,
                    allowDictionaryCreation: false,
                },
                signal,
            ),
        ).rejects.toThrow('يلزم تأكيد إنشاء القاموس.');

        expect(
            JSON.parse(
                fetchMock.mock.calls[1][1].body,
            ).allowDictionaryCreation,
        ).toBe(false);
    });

    it('applies the exact source revision', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            Response.json(applied),
        );

        const result = await api.applyCorrection(
            {
                confirmationId,
                audioRevision: 1,
            },

            signal,
        );

        expect(result.audioRevision).toBe(2);

        expect(result.unchangedSentences).toBe(16);

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/v1/sessions/current/corrections/apply',
            expect.objectContaining({
                method: 'POST',

                body: JSON.stringify({
                    confirmationId,
                    audioRevision: 1,
                }),
            }),
        );

        const options = fetchMock.mock.calls[1][1];

        expect(
            options.headers.get('X-Session-Token'),
        ).toBe(token);

        expect(
            options.headers.get('X-App-Request'),
        ).toBe('1');
    });

    it('preserves the backend stale revision message', async () => {
        const { api, signal, fetchMock } = await setup();

        const message =
            'تغيّر التسجيل أو الكلمات المحددة. راجع ملخص التصحيح مرة أخرى.';

        fetchMock.mockResolvedValueOnce(
            Response.json(
                {
                    code: 'CORRECTION_PREVIEW_STALE',
                    message,
                },
                { status: 409 },
            ),
        );

        await expect(
            api.applyCorrection(
                {
                    confirmationId,
                    audioRevision: 1,
                },
                signal,
            ),
        ).rejects.toThrow(message);

        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('recognizes correction results returned by retry', async () => {
        const { api, signal, fetchMock } = await setup();

        fetchMock.mockResolvedValueOnce(
            Response.json(applied),
        );

        const result = await api.retry(
            confirmationId,
            true,
            signal,
        );

        expect(result).toMatchObject({
            audioRevision: 2,
            regeneratedSentences: 2,
        });

        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/v1/sessions/current/retry',
            expect.objectContaining({
                method: 'POST',
            }),
        );
    });
});
