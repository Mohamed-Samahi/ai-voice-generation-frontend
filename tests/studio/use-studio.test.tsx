import type { ReactNode } from 'react';
import { toast } from '@/components/ui/toast';

import { act, renderHook, waitFor } from '@testing-library/react';

import { QueryClientProvider } from '@tanstack/react-query';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createQueryClient } from '@/lib/query/query-client';

import { useStudio } from '@/hooks/studio/use-studio';

import { StudioApi } from '@/features/studio/studio.api';

import type {
    GenerationInput,
    GenerationPreview,
    WorkflowSession,
} from '@/features/studio/studio.schema';

const input: GenerationInput = {
    title: '',
    hadeeth: 'السَّلَامُ عَلَيْكُمْ.',
    text: '',
    deliveryStyle: 'auto',
    requiredTagIds: [],
};

const preview: GenerationPreview = {
    sections: input,
    confirmationId: '5a3977fb-3df7-4f39-92bd-176060e1f156',

    title: 'تأكيد توليد التسجيل الصوتي',

    counts: {
        words: 2,
        characters: 20,
        sentences: 1,
    },

    voice: {
        id: 'voice-1',
        name: 'صوت تجريبي',

        settings: {
            stability: 0.5,
            similarity_boost: 0.8,
        },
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
};

const session: WorkflowSession = {
    sessionId: 'session-1',
    status: 'idle',
    audioRevision: 0,
    totalSentences: 0,
    completedSentences: 0,
    hasFinalAudio: false,
    currentStep: null,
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
    vi.restoreAllMocks();
});

function setup() {
    const client = createQueryClient();

    function Wrapper({ children }: { children: ReactNode }) {
        return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }

    vi.spyOn(StudioApi.prototype, 'create').mockResolvedValue(session);

    vi.spyOn(StudioApi.prototype, 'preview').mockResolvedValue(preview);

    vi.spyOn(StudioApi.prototype, 'subscribe').mockImplementation(
        (signal) =>
            new Promise<void>((resolve) => {
                signal.addEventListener('abort', () => resolve(), { once: true });
            }),
    );

    const hook = renderHook(() => useStudio('user-1'), { wrapper: Wrapper });

    return {
        ...hook,
        client,
    };
}

describe('Generation workflow', () => {
    it('does not generate when preview is dismissed', async () => {
        const { result, client } = setup();

        const prepare = vi.spyOn(StudioApi.prototype, 'prepare');

        const generate = vi.spyOn(StudioApi.prototype, 'generate');

        vi.spyOn(StudioApi.prototype, 'dismiss').mockResolvedValue(undefined);

        act(() => {
            result.current.requestPreview(input);
        });

        await waitFor(() => {
            expect(result.current.preview).toEqual(preview);
        });

        act(() => {
            result.current.dismissPreview();
        });

        await waitFor(() => {
            expect(result.current.preview).toBeNull();
        });

        expect(prepare).not.toHaveBeenCalled();

        expect(generate).not.toHaveBeenCalled();

        client.clear();
    });

    it('waits for review and starts exactly one generation after double confirmation', async () => {
        const { result, client } = setup();

        const info = vi.spyOn(toast, 'info').mockImplementation(() => {});
        const notice = 'استُخدم النص الذي راجعته بتشكيله الأصلي.';
        const prepare = vi.spyOn(StudioApi.prototype, 'prepare').mockResolvedValue({
            sessionId: 'session-1',
            status: 'prepared',
            preparationNotice: notice,
            scriptRevision: 1,

            sentences: [
                {
                    id: 's0',
                    index: 0,
                    originalText: input.hadeeth,
                    words: [],
                },
            ],
        });

        const generate = vi.spyOn(StudioApi.prototype, 'generate').mockResolvedValue({
            sessionId: 'session-1',
            status: 'reviewing',
            completedSentences: 1,
            hasFinalAudio: true,
        });

        vi.spyOn(StudioApi.prototype, 'current').mockResolvedValue({
            ...session,
            status: 'reviewing',
            audioRevision: 1,
            hasFinalAudio: true,
            totalSentences: 1,
            completedSentences: 1,
        });

        act(() => {
            result.current.requestPreview(input);
        });

        await waitFor(() => {
            expect(result.current.preview).toEqual(preview);
        });

        act(() => {
            result.current.confirmGeneration();
            result.current.confirmGeneration();
        });

        await waitFor(() => expect(result.current.session?.status).toBe('prepared'));
        expect(generate).not.toHaveBeenCalled();
        const sections = { title: '', hadeeth: '[firm] ' + input.hadeeth, text: '' };
        const review = vi
            .spyOn(StudioApi.prototype, 'saveScript')
            .mockResolvedValue({ ...result.current.script!, scriptRevision: 2 });
        act(() => {
            result.current.reviewAndGenerate(sections, undefined);
            result.current.reviewAndGenerate(sections, undefined);
        });
        await waitFor(() => expect(result.current.session?.status).toBe('reviewing'));
        expect(review).toHaveBeenCalledTimes(1);
        expect(review).toHaveBeenCalledWith(
            1,
            sections,
            { voice: undefined },
            expect.any(AbortSignal),
        );
        expect(prepare).toHaveBeenCalledTimes(1);
        expect(info).toHaveBeenCalledExactlyOnceWith('راجع النص قبل التوليد', {
            description: notice,
        });

        expect(generate).toHaveBeenCalledTimes(1);

        client.clear();
    });

    it('prevents downloading before approval', () => {
        const { result, client } = setup();

        const download = vi.spyOn(StudioApi.prototype, 'download');

        act(() => {
            result.current.download();
        });

        expect(download).not.toHaveBeenCalled();

        client.clear();
    });
});

it('removes the previous failure immediately during a retry and stops at review', async () => {
    const { result, client } = setup();
    const failure: NonNullable<WorkflowSession['failure']> = {
        id: '18907f83-5a91-4337-9897-fb306040a8d9',
        code: 'INVALID_OUTPUT',
        step: 'script_preparation',
        message: 'تعذّر إعداد النص',
        sentenceId: null,
        retryable: false,
        recovery: 'review',
    };
    vi.spyOn(StudioApi.prototype, 'create').mockResolvedValue({
        ...session,
        status: 'failed',
        failure,
    });
    const generate = vi.spyOn(StudioApi.prototype, 'generate');
    let finish!: () => void;
    const waiting = new Promise<void>((resolve) => {
        finish = resolve;
    });
    vi.spyOn(StudioApi.prototype, 'retry').mockImplementation(async () => {
        await waiting;
        return {
            sessionId: session.sessionId,
            scriptRevision: 1,
            status: 'prepared' as const,
            sentences: [{ id: 's0', index: 0, originalText: input.hadeeth, words: [] }],
        };
    });
    act(() => result.current.requestPreview(input));
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.session?.failure).toEqual(failure);
    act(() => result.current.retry(true));
    expect(result.current.session?.failure).toBeNull();
    expect(result.current.operation).toBe('retry');
    await act(async () => finish());
    await waitFor(() => expect(result.current.session?.status).toBe('prepared'));
    expect(result.current.session?.failure).toBeNull();
    expect(generate).not.toHaveBeenCalled();
    client.clear();
});
