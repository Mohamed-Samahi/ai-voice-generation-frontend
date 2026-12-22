import { render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AudioPlayer } from '@/features/studio/audio-player';
import { StudioApi } from '@/features/studio/studio.api';

afterEach(() => vi.unstubAllGlobals());

it('loads full audio and each sentence immediately and releases URLs on unmount', async () => {
    const api = new StudioApi('user');
    const request = vi
        .spyOn(api, 'audio')
        .mockResolvedValue({ blob: async () => new Blob(['audio']) } as Response);
    const release = vi.fn();
    class LocalURL extends URL {
        static createObjectURL = vi.fn(() => 'blob:test');
        static revokeObjectURL = release;
    }
    vi.stubGlobal('URL', LocalURL);
    const view = render(
        <>
            <AudioPlayer label="الكامل" api={api} onPlay={vi.fn()} />
            <AudioPlayer label="الجملة" sentenceId="s1" api={api} onPlay={vi.fn()} />
        </>,
    );
    expect(request.mock.calls.map((call) => call[1])).toEqual([undefined, 's1']);
    await waitFor(() => expect(view.container.querySelectorAll('audio[src]')).toHaveLength(2));
    view.unmount();
    expect(release).toHaveBeenCalledTimes(2);
});
