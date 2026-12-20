'use client';

import {
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    LoaderCircle,
    Play,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
    getErrorMessage,
} from '@/lib/api/api-error';

import type { StudioApi } from './studio.api';

interface AudioPlayerProps {
    api: StudioApi;
    label: string;
    sentenceId?: string;
    onPlay: (player: HTMLAudioElement) => void;
}

export function AudioPlayer({
    api,
    label,
    sentenceId,
    onPlay,
}: AudioPlayerProps) {
    const audioRef = useRef<HTMLAudioElement>(null);

    const requestRef = useRef<AbortController | null>(
        null,
    );

    const urlRef = useRef<string | null>(null);

    const [source, setSource] = useState<string | null>(
        null,
    );

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState<string | null>(
        null,
    );

    useEffect(() => {
        const player = audioRef.current;

        function release() {
            requestRef.current?.abort();

            player?.pause();

            if (urlRef.current) {
                URL.revokeObjectURL(urlRef.current);

                urlRef.current = null;
            }
        }

        window.addEventListener('voice:clear', release);

        window.addEventListener('auth:expired', release);

        return () => {
            release();

            window.removeEventListener(
                'voice:clear',
                release,
            );

            window.removeEventListener(
                'auth:expired',
                release,
            );
        };
    }, []);

    async function load() {
        if (requestRef.current || source) {
            return;
        }

        const controller = new AbortController();

        requestRef.current = controller;

        setLoading(true);

        setError(null);

        try {
            const response = await api.audio(
                controller.signal,
                sentenceId,
            );

            const blob = await response.blob();

            controller.signal.throwIfAborted();

            if (
                blob.size === 0 ||
                !blob.type.startsWith('audio/mpeg')
            ) {
                throw new Error('Invalid audio payload');
            }

            const url = URL.createObjectURL(blob);

            urlRef.current = url;

            setSource(url);
        } catch (cause) {
            if (!controller.signal.aborted) {
                setError(getErrorMessage(cause));
            }
        } finally {
            requestRef.current = null;

            if (!controller.signal.aborted) {
                setLoading(false);
            }
        }
    }

    return (
        <div className="min-w-0 space-y-3">
            {!source && (
                <Button
                    variant="outline"
                    className="min-h-12 w-full"
                    disabled={loading}
                    title={label}
                    onClick={() => void load()}
                >
                    {loading ? (
                        <LoaderCircle
                            aria-hidden="true"
                            className="animate-spin motion-reduce:animate-none"
                        />
                    ) : (
                        <Play aria-hidden="true" />
                    )}

                    {loading
                        ? 'جارٍ تحميل الصوت...'
                        : label}
                </Button>
            )}

            <audio
                ref={audioRef}
                hidden={!source}
                controls
                preload="none"
                src={source ?? undefined}
                aria-label={label}
                title={label}
                className="studio-player"
                onPlay={(event) =>
                    onPlay(event.currentTarget)
                }
                onError={() => {
                    if (source) {
                        setError(
                            'تعذّر تشغيل الملف الصوتي على هذا الجهاز.',
                        );
                    }
                }}
            />

            {error && (
                <p role="alert" className="settings-error">
                    {error}
                </p>
            )}
        </div>
    );
}