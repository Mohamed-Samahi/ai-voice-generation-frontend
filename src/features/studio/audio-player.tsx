'use client';
import { toast } from '@/components/ui/toast';

import { useEffect, useState } from 'react';

import { LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { getErrorMessage } from '@/lib/api/api-error';

import type { StudioApi } from './studio.api';

interface AudioPlayerProps {
    api: StudioApi;
    label: string;
    sentenceId?: string;
    onPlay: (player: HTMLAudioElement) => void;
}

export function AudioPlayer({ api, label, sentenceId, onPlay }: AudioPlayerProps) {
    const [attempt, setAttempt] = useState(0);
    const [src, setSrc] = useState<string>();
    const [error, setError] = useState<string>();
    useEffect(() => {
        const controller = new AbortController();
        let url: string | undefined;
        async function load() {
            try {
                const response = await api.audio(controller.signal, sentenceId);
                const blob = await response.blob();
                controller.signal.throwIfAborted();
                url = URL.createObjectURL(blob);
                setSrc(url);
            } catch (cause) {
                if (controller.signal.aborted) return;
                setError(getErrorMessage(cause));
                toast.error('تعذّر تجهيز الصوت', {id:'player',description:'يمكنك إعادة المحاولة من مشغّل الصوت.'});
            }
        }
        void load();
        return () => {
            controller.abort();
            if (url) URL.revokeObjectURL(url);
        };
    }, [api, attempt, sentenceId]);
    return (
        <div className="space-y-2">
            <audio
                className="w-full"
                controls
                preload="auto"
                aria-label={label}
                src={src}
                onPlay={(e) => onPlay(e.currentTarget)}
                onError={() => {
                    if (src) setError('تعذّر تشغيل هذا المقطع.');
                }}
            />
            {!src && !error && (
                <span role="status" className="flex items-center gap-2 text-sm">
                    <LoaderCircle className="size-4 animate-spin" />
                    جارٍ تجهيز الصوت…
                </span>
            )}
            {error && (
                <div className="section-row">
                    <p className="settings-error" role="alert">
                        {error}
                    </p>
                    <Button
                        variant="outline"
                        onClick={() => {
                            setError(undefined);
                            setSrc(undefined);
                            setAttempt((n) => n + 1);
                        }}
                    >
                        إعادة المحاولة
                    </Button>
                </div>
            )}
        </div>
    );
}
