import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    updateSettings,
} from '@/features/settings/settings.api';

import {
    settingsSchema,
} from '@/features/settings/settings.schema';

import { settingsFixture } from '../fixtures/settings';

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('Personal settings', () => {
    it('rejects unmasked credentials in responses', () => {
        const result = settingsSchema.safeParse({
            ...settingsFixture,
            geminiApiKey: 'unmasked-private-api-key',
        });

        expect(result.success).toBe(false);
    });

    it('disconnects a provider with null', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            Response.json(settingsFixture),
        );

        vi.stubGlobal('fetch', fetchMock);

        await updateSettings('user-1', {
            elevenLabsApiKey: null,
        });

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/v1/settings',
            expect.objectContaining({
                method: 'PATCH',
                body: JSON.stringify({
                    elevenLabsApiKey: null,
                }),
            }),
        );
    });

    it('preserves invalid replacement errors', async () => {
        const message = 'مفتاح Gemini غير صالح.';

        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                Response.json(
                    {
                        code: 'GEMINI_KEY_INVALID',
                        message,
                    },
                    { status: 422 },
                ),
            ),
        );

        await expect(
            updateSettings('user-1', {
                geminiApiKey: 'invalid-replacement-key',
            }),
        ).rejects.toThrow(message);
    });

    it('rejects unsupported voice parameters', async () => {
        const fetchMock = vi.fn();

        vi.stubGlobal('fetch', fetchMock);

        const input = {
            voiceSettings: {
                stability: 0.5,
                speed: 1.5,
            },
        };

        await expect(
            updateSettings('user-1', input),
        ).rejects.toThrow();

        expect(fetchMock).not.toHaveBeenCalled();
    });
});