'use client';

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    getRecordingAudio,
} from '@/features/recordings/recordings.api';

import { getErrorMessage } from '@/lib/api/api-error';

type MediaAction = 'audio' | 'download';

interface MediaState {
    recordingId: string;

    action: MediaAction;

    url?: string;

    error?: string;
}

export function useRecordingMedia(userId: string) {
    const [media, setMedia] =
        useState<MediaState | null>(null);

    const controllerRef =
        useRef<AbortController | null>(null);

    const urlRef = useRef<string | null>(null);

    const release = useCallback(() => {
        controllerRef.current?.abort();

        controllerRef.current = null;

        if (urlRef.current) {
            URL.revokeObjectURL(urlRef.current);

            urlRef.current = null;
        }
    }, []);

    const stop = useCallback(() => {
        release();

        setMedia(null);
    }, [release]);

    useEffect(() => {
        window.addEventListener('voice:clear', stop);

        return () => {
            window.removeEventListener(
                'voice:clear',
                stop,
            );

            release();
        };
    }, [release, stop]);

    async function prepare(
        recordingId: string,
        action: MediaAction,
    ) {
        if (
            controllerRef.current &&
            !controllerRef.current.signal.aborted
        ) {
            return;
        }

        release();

        const controller = new AbortController();

        controllerRef.current = controller;

        setMedia({
            recordingId,
            action,
        });

        try {
            const blob = await getRecordingAudio(
                userId,
                recordingId,
                action,
                controller.signal,
            );

            controller.signal.throwIfAborted();

            const url = URL.createObjectURL(blob);

            urlRef.current = url;

            setMedia({
                recordingId,
                action,
                url,
            });
        } catch (error) {
            if (controller.signal.aborted) {
                return;
            }

            setMedia({
                recordingId,
                action,

                error: getErrorMessage(error),
            });
        } finally {
            if (controllerRef.current === controller) {
                controllerRef.current = null;
            }
        }
    }

    function playbackFailed() {
        release();

        setMedia((current) =>
            current
                ? {
                    recordingId: current.recordingId,

                    action: current.action,

                    error: 'تعذّر تشغيل الملف الصوتي.',
                }
                : null,
        );
    }

    return {
        media,

        prepare,

        stop,

        playbackFailed,

        isPreparing: Boolean(
            media &&
            !media.url &&
            !media.error,
        ),
    };
}