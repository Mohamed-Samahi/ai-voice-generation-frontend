import {
    describe,
    expect,
    it,
} from 'vitest';

import {
    getVoicePreviewUrl,
} from '@/lib/voice-preview';

describe('Voice preview URLs', () => {
    it('allows ElevenLabs public voice previews', () => {
        const url =
            'https://storage.googleapis.com/eleven-public-prod/premade/voices/example.mp3';

        expect(getVoicePreviewUrl(url)).toBe(url);
    });

    it.each([
        'http://storage.googleapis.com/eleven-public-prod/example.mp3',
        'https://storage.googleapis.com/other-bucket/example.mp3',
        'https://storage.googleapis.com.evil.example/eleven-public-prod/example.mp3',
        'https://example.com/example.mp3',
        'javascript:alert(1)',
        'invalid-url',
        '',
        null,
        undefined,
    ])('rejects unsupported preview URL %s', (url) => {
        expect(getVoicePreviewUrl(url)).toBeNull();
    });
});