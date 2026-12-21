import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    createDictionary,
    recoverDictionary,
    getVoices,
    getDictionaries,
    getDictionaryEntries,
} from '@/features/audio/audio.api';

afterEach(() => {
    vi.unstubAllGlobals();
});

function mockResponse(data: unknown, status = 200) {
    const fetchMock = vi.fn().mockResolvedValue(
        Response.json(data, { status }),
    );

    vi.stubGlobal('fetch', fetchMock);

    return fetchMock;
}

describe('Audio resources', () => {
    it('supports an empty voice collection', async () => {
        mockResponse({
            total: 0,
            voices: [],
        });

        const result = await getVoices('user-1');

        expect(result.voices).toEqual([]);
    });

    it('preserves provider permission errors', async () => {
        const message = 'لا توجد صلاحية لقراءة القواميس.';

        mockResponse(
            {
                code: 'DICTIONARY_READ_PERMISSION',
                message,
            },
            403,
        );

        await expect(getDictionaries('user-1')).rejects.toThrow(
            message,
        );
    });

    it('requires explicit dictionary confirmation', async () => {
        const fetchMock = mockResponse(
            {
                message: 'تم إنشاء القاموس.',
                dictionary: {
                    id: 'dictionary-1',
                    name: 'قاموسي',
                    versionId: 'version-1',
                    recovered: false,
                    settingsRevision: 5,
                },
            },
            201,
        );

        await createDictionary('user-1', 3);

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/audio/dictionaries',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({
                    confirmation: 'CREATE_DICTIONARY',
                    settingsRevision: 3,
                }),
            }),
        );

        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('recovers without authorizing another creation', async () => {
        const fetchMock = mockResponse({
            message: 'تم استرداد القاموس.',
            dictionary: {
                id: 'dictionary-1',
                name: 'قاموسي',
                versionId: 'version-1',
                recovered: true,
                settingsRevision: 6,
            },
        });

        await recoverDictionary('user-1', 5);

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/audio/dictionaries/recover',
            expect.objectContaining({
                method: 'POST',
                body: JSON.stringify({
                    settingsRevision: 5,
                }),
            }),
        );
    });

    it('preserves Arabic tashkeel in exact searches', async () => {
        const fetchMock = mockResponse({
            dictionary: null,
            total: 0,
            entries: [],
            match: 'missing',
        });

        const word = 'عَلَمٌ';

        await getDictionaryEntries('user-1', word);

        const url = new URL(
            fetchMock.mock.calls[0][0],
            'http://localhost',
        );

        expect(url.searchParams.get('word')).toBe(word);
    });
});