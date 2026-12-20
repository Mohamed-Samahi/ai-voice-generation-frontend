import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    getRecordingAudio,
    getRecordings,
    recordingKeys,
    removeRecording,
} from '@/features/recordings/recordings.api';

const recordingId =
    '6bf46e34-a56b-49e2-a7e4-650a742598ac';

const userId = 'user-1';

const signal = new AbortController().signal;

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('Recording history API', () => {
    it('isolates recording caches by account', () => {
        expect(
            recordingKeys.list('user-1', ''),
        ).not.toEqual(
            recordingKeys.list('user-2', ''),
        );
    });

    it('requests the first page without a cursor', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            Response.json({
                items: [],
                nextCursor: null,
            }),
        );

        vi.stubGlobal('fetch', fetchMock);

        await getRecordings({
            userId,
            search: '',
            cursor: null,
            signal,
        });

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/recordings?limit=20',
            expect.objectContaining({
                method: 'GET',
                cache: 'no-store',
            }),
        );

        expect(
            fetchMock.mock.calls[0][1].headers.get(
                'X-Expected-User',
            ),
        ).toBe(userId);
    });

    it('encodes Arabic search and cursor values', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            Response.json({
                items: [],
                nextCursor: null,
            }),
        );

        vi.stubGlobal('fetch', fetchMock);

        await getRecordings({
            userId,
            search: 'حديث اليوم',
            cursor: 'next+page=2',
            signal,
        });

        const url = new URL(
            fetchMock.mock.calls[0][0],
            'http://localhost',
        );

        expect(url.searchParams.get('search')).toBe(
            'حديث اليوم',
        );

        expect(url.searchParams.get('cursor')).toBe(
            'next+page=2',
        );
    });

    it('returns a complete MP3 for playback', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(new Uint8Array([1, 2, 3]), {
                headers: {
                    'Content-Type': 'audio/mpeg',
                    'Content-Length': '3',
                },
            }),
        );

        vi.stubGlobal('fetch', fetchMock);

        const blob = await getRecordingAudio(
            userId,
            recordingId,
            'audio',
            signal,
        );

        expect(blob.size).toBe(3);

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/v1/recordings/${recordingId}/audio`,
            expect.anything(),
        );
    });

    it('uses the dedicated download endpoint', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(new Uint8Array([1, 2, 3]), {
                headers: {
                    'Content-Type': 'audio/mpeg',
                },
            }),
        );

        vi.stubGlobal('fetch', fetchMock);

        await getRecordingAudio(
            userId,
            recordingId,
            'download',
            signal,
        );

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/v1/recordings/${recordingId}/download`,
            expect.anything(),
        );
    });

    it('rejects partial recording responses', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                new Response(new Uint8Array([1, 2]), {
                    status: 206,

                    headers: {
                        'Content-Type': 'audio/mpeg',

                        'Content-Range': 'bytes 0-1/10',
                    },
                }),
            ),
        );

        await expect(
            getRecordingAudio(
                userId,
                recordingId,
                'audio',
                signal,
            ),
        ).rejects.toThrow();
    });

    it('rejects incomplete MP3 content', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                new Response(new Uint8Array([1, 2]), {
                    headers: {
                        'Content-Type': 'audio/mpeg',

                        'Content-Length': '20',
                    },
                }),
            ),
        );

        await expect(
            getRecordingAudio(
                userId,
                recordingId,
                'audio',
                signal,
            ),
        ).rejects.toThrow();
    });

    it('preserves missing recording errors without regeneration', async () => {
        const message =
            'لم يعد التسجيل متاحًا لدى مزود الخدمة.';

        const fetchMock = vi.fn().mockResolvedValue(
            Response.json(
                {
                    code: 'HISTORY_ITEM_MISSING',
                    message,
                },
                {
                    status: 410,
                },
            ),
        );

        vi.stubGlobal('fetch', fetchMock);

        await expect(
            getRecordingAudio(
                userId,
                recordingId,
                'audio',
                signal,
            ),
        ).rejects.toMatchObject({
            status: 410,
            message,
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('removes only the requested recording', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(null, {
                status: 204,
            }),
        );

        vi.stubGlobal('fetch', fetchMock);

        await removeRecording(userId, recordingId);

        expect(fetchMock).toHaveBeenCalledWith(
            `/api/v1/recordings/${recordingId}`,
            expect.objectContaining({
                method: 'DELETE',
            }),
        );

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });
});