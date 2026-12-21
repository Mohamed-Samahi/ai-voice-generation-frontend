import type { ReactNode } from 'react';

import {
    act,
    renderHook,
} from '@testing-library/react';

import {
    QueryClientProvider,
} from '@tanstack/react-query';

import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    createQueryClient,
} from '@/lib/query/query-client';

import {
    authKeys,
} from '@/features/auth/auth.api';

import {
    settingsKeys,
} from '@/features/settings/settings.api';

import {
    audioKeys,
} from '@/features/audio/audio.api';

import {
    useSettingsEditor,
} from '@/hooks/settings/use-settings-editor';

import { settingsFixture } from '../fixtures/settings';

afterEach(() => {
    vi.unstubAllGlobals();
});

function setup() {
    const client = createQueryClient();

    const userId = 'user-1';

    client.setQueryData(authKeys.me(), {
        user: {
            id: userId,
            name: 'محمد',
            email: null,
            picture: null,
        },
        expiresAt: '2030-01-01T00:00:00.000Z',
    });

    client.setQueryData(
        settingsKeys.current(userId),
        settingsFixture,
    );

    function Wrapper({
        children,
    }: {
        children: ReactNode;
    }) {
        return (
            <QueryClientProvider client={client}>
                {children}
            </QueryClientProvider>
        );
    }

    const hook = renderHook(
        () =>
            useSettingsEditor(
                userId,
                settingsFixture,
            ),
        {
            wrapper: Wrapper,
        },
    );

    return {
        ...hook,
        client,
        userId,
    };
}

describe('Settings editor', () => {
    it('updates the cache without another GET', async () => {
        const saved = {
            ...settingsFixture,
            deliveryStyle: 'calm',
            settingsRevision: 1,
        };

        const fetchMock = vi.fn().mockResolvedValue(
            Response.json(saved),
        );

        vi.stubGlobal('fetch', fetchMock);

        const { result, client, userId } = setup();

        await act(async () => {
            await result.current.save('preferences', {
                deliveryStyle: 'calm',
            });
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);

        expect(
            client.getQueryData(
                settingsKeys.current(userId),
            ),
        ).toEqual(saved);

        client.clear();
    });

    it('does not retain provider secrets in mutation variables', async () => {
        const secret = 'private-test-credential-1234';

        const saved = {
            ...settingsFixture,
            geminiApiKey: '********1234',
            settingsRevision: 1,
        };

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                Response.json(saved),
            ),
        );

        const { result, client } = setup();

        await act(async () => {
            await result.current.save('geminiApiKey', {
                geminiApiKey: secret,
            });
        });

        const mutations = client
            .getMutationCache()
            .getAll();

        for (const mutation of mutations) {
            expect(mutation.state.variables).toBeUndefined();
        }

        const cachedData = client
            .getQueryCache()
            .getAll()
            .map((query) => query.state.data);

        expect(JSON.stringify(cachedData)).not.toContain(
            secret,
        );

        client.clear();
    });

    it('prevents simultaneous duplicate writes', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            Response.json(settingsFixture),
        );

        vi.stubGlobal('fetch', fetchMock);

        const { result, client } = setup();

        await act(async () => {
            await Promise.all([
                result.current.save('preferences', {
                    deliveryStyle: 'calm',
                }),

                result.current.save('preferences', {
                    deliveryStyle: 'calm',
                }),
            ]);
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);

        client.clear();
    });

    it('refreshes settings on revision conflict', async () => {
        const latest = {
            ...settingsFixture,
            settingsRevision: 10,
        };

        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                Response.json(
                    {
                        code: 'SETTINGS_CONFLICT',
                        message: 'تم تعديل الإعدادات.',
                    },
                    { status: 409 },
                ),
            )
            .mockResolvedValueOnce(
                Response.json(latest),
            );

        vi.stubGlobal('fetch', fetchMock);

        const { result, client, userId } = setup();

        await act(async () => {
            await result.current.save('preferences', {
                deliveryStyle: 'calm',
            });
        });

        expect(fetchMock).toHaveBeenCalledTimes(2);

        expect(
            client.getQueryData(
                settingsKeys.current(userId),
            ),
        ).toEqual(latest);

        client.clear();
    });

    it('clears previous ElevenLabs resources', async () => {
        const { result, client, userId } = setup();

        const key = audioKeys.voices(userId, null);

        client.setQueryData(key, {
            total: 1,
            voices: [
                {
                    id: 'old-voice',
                    name: 'Old voice',
                },
            ],
        });

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                Response.json(settingsFixture),
            ),
        );

        await act(async () => {
            await result.current.save(
                'elevenLabsApiKey',
                {
                    elevenLabsApiKey: null,
                },
            );
        });

        expect(client.getQueryData(key)).toBeUndefined();

        client.clear();
    });

    it('rejects writes from a previous account', async () => {
        const fetchMock = vi.fn();

        vi.stubGlobal('fetch', fetchMock);

        const { result, client } = setup();

        client.setQueryData(authKeys.me(), {
            user: {
                id: 'user-2',
            },
        });

        await act(async () => {
            await result.current.save('preferences', {
                deliveryStyle: 'emotional',
            });
        });

        expect(fetchMock).not.toHaveBeenCalled();

        client.clear();
    });

    it('preserves the backend refresh error message', async () => {
        const message =
            'تعذّر تحميل إعدادات الحساب حاليًا.';

        const fetchMock = vi.fn().mockResolvedValue(
            Response.json(
                {
                    code: 'SETTINGS_UNAVAILABLE',
                    message,
                },
                {
                    status: 503,
                },
            ),
        );

        vi.stubGlobal('fetch', fetchMock);

        const { result, client, userId } = setup();

        await act(async () => {
            await result.current.refresh();
        });

        expect(
            result.current.refreshRequired,
        ).toBe(true);

        expect(
            result.current.refreshError,
        ).toBe(message);

        const [, options] = fetchMock.mock.calls[0];

        expect(
            options.headers.get('X-Expected-User'),
        ).toBe(encodeURIComponent(userId));

        client.clear();
    });
});