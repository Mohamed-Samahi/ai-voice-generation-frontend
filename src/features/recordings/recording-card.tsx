'use client';

import {
    CirclePlay,
    Download,
    LoaderCircle,
    Trash2,
    X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
    ConfirmAction,
} from '@/components/shared/confirm-action';

import type {
    useRecordingMedia,
} from '@/hooks/recordings/use-recording-media';

import type { Recording } from './recordings.schema';

interface RecordingCardProps {
    recording: Recording;

    player: ReturnType<typeof useRecordingMedia>;

    removingId?: string;

    onRemove: (recordingId: string) => void;
}

const dateFormatter = new Intl.DateTimeFormat(
    'ar-AE',
    {
        dateStyle: 'medium',

        timeStyle: 'short',

        timeZone: 'Asia/Dubai',
    },
);

export function RecordingCard({
    recording,
    player,
    removingId,
    onRemove,
}: RecordingCardProps) {
    const active =
        player.media?.recordingId === recording.id
            ? player.media
            : null;

    const removing = removingId === recording.id;

    return (
        <article
            className="app-panel shadow-surface flex min-w-0 flex-col gap-4 bg-white"
            aria-labelledby={`recording-${recording.id}`}
        >
            <header className="flex flex-col gap-2">
                <h2
                    id={`recording-${recording.id}`}
                    className="heading-card wrap-anywhere"
                >
                    {recording.title}
                </h2>

                <time
                    dateTime={recording.createdAt}
                    className="text-tertiary-600 text-sm"
                >
                    {dateFormatter.format(
                        new Date(recording.createdAt),
                    )}
                </time>
            </header>

            <div className="flex flex-wrap items-center gap-2">
                <Button
                    className="min-h-11 flex-1"
                    disabled={
                        player.isPreparing ||
                        Boolean(removingId)
                    }
                    title="تجهيز التسجيل والاستماع إليه"
                    onClick={() =>
                        void player.prepare(
                            recording.id,
                            'audio',
                        )
                    }
                >
                    <CirclePlay aria-hidden="true" />

                    استماع
                </Button>

                <Button
                    variant="outline"
                    className="min-h-11 flex-1"
                    disabled={
                        player.isPreparing ||
                        Boolean(removingId)
                    }
                    title="تجهيز التسجيل للتنزيل بصيغة MP3"
                    onClick={() =>
                        void player.prepare(
                            recording.id,
                            'download',
                        )
                    }
                >
                    <Download aria-hidden="true" />

                    تنزيل
                </Button>

                <ConfirmAction
                    trigger={
                        <Button
                            variant="ghost"
                            className="text-destructive size-11 shrink-0"
                            disabled={Boolean(removingId)}
                            aria-label={`إزالة ${recording.title} من السجل`}
                            title="إزالة التسجيل من السجل"
                        >
                            {removing ? (
                                <LoaderCircle
                                    aria-hidden="true"
                                    className="animate-spin motion-reduce:animate-none"
                                />
                            ) : (
                                <Trash2 aria-hidden="true" />
                            )}
                        </Button>
                    }
                    title="إزالة من السجل"
                    description={`هل تريد إزالة «${recording.title}» من سجلك؟ ستبقى الملفات الصوتية الأصلية في حسابك لدى ElevenLabs.`}
                    confirmLabel="إزالة من السجل"
                    onConfirm={() => {
                        if (active) {
                            player.stop();
                        }

                        onRemove(recording.id);
                    }}
                />
            </div>

            {active && (
                <div className="bg-primary-50 flex min-w-0 flex-col gap-3 rounded-2xl p-3">
                    <div className="flex items-center justify-between gap-3">
                        <div
                            role="status"
                            className="flex items-center gap-2 text-sm"
                        >
                            {player.isPreparing && (
                                <>
                                    <LoaderCircle
                                        aria-hidden="true"
                                        className="size-5 animate-spin motion-reduce:animate-none"
                                    />

                                    جارٍ تجهيز التسجيل...
                                </>
                            )}

                            {active.url && (
                                <span>
                                    {active.action === 'audio'
                                        ? 'التسجيل جاهز للاستماع'
                                        : 'التسجيل جاهز للتنزيل'}
                                </span>
                            )}
                        </div>

                        <Button
                            variant="ghost"
                            className="size-11 shrink-0"
                            aria-label="إغلاق التسجيل"
                            title="إغلاق التسجيل وإيقاف التجهيز"
                            onClick={player.stop}
                        >
                            <X aria-hidden="true" />
                        </Button>
                    </div>

                    {active.error && (
                        <p
                            role="alert"
                            className="text-destructive text-sm leading-7"
                        >
                            {active.error}
                        </p>
                    )}

                    {active.url &&
                        active.action === 'audio' && (
                            <audio
                                key={active.url}
                                src={active.url}
                                controls
                                preload="metadata"
                                className="w-full min-w-0"
                                aria-label={`تشغيل ${recording.title}`}
                                title="تشغيل التسجيل والتحكم في موضع الاستماع"
                                onError={player.playbackFailed}
                            />
                        )}

                    {active.url &&
                        active.action === 'download' && (
                            <Button
                                asChild
                                className="min-h-11"
                            >
                                <a
                                    href={active.url}
                                    download={`recording-${recording.id}.mp3`}
                                    title="حفظ التسجيل على جهازك"
                                >
                                    <Download aria-hidden="true" />

                                    حفظ الملف MP3
                                </a>
                            </Button>
                        )}
                </div>
            )}
        </article>
    );
}