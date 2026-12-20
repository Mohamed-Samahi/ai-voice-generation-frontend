'use client';

import {
    useRef,
    useState,
} from 'react';

import {
    CheckCircle2,
    Download,
    Headphones,
    RefreshCw,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { Input } from '@/components/ui/input';

import {
    ConfirmAction,
} from '@/components/shared/confirm-action';

import {
    useRetryDelay,
} from '@/hooks/studio/use-retry-delay';

import type {
    StudioController,
} from '@/hooks/studio/use-studio';

import { AudioPlayer } from './audio-player';

interface RecordingReviewProps {
    studio: StudioController;
}

export function RecordingReview({
    studio,
}: RecordingReviewProps) {
    const [title, setTitle] = useState('');

    const [activeSentence, setActiveSentence] =
        useState<string | null>(null);

    const playingRef =
        useRef<HTMLAudioElement | null>(null);

    const history = studio.approval?.history;

    const remaining = useRetryDelay(history?.retryAt);

    const { session, script } = studio;

    if (!session || !session.hasFinalAudio) {
        return null;
    }

    const approved = session.status === 'approved';

    function handlePlay(player: HTMLAudioElement) {
        if (
            playingRef.current &&
            playingRef.current !== player
        ) {
            playingRef.current.pause();
        }

        playingRef.current = player;
    }

    return (
        <div className="section-content">
            <section className="studio-panel">
                <div className="flex items-center gap-3">
                    <span className="settings-icon">
                        <Headphones aria-hidden="true" />
                    </span>

                    <h2 className="heading-card">
                        {approved
                            ? 'التسجيل المعتمد'
                            : 'مراجعة التسجيل'}
                    </h2>
                </div>

                <AudioPlayer
                    key={`full-${session.audioRevision}`}
                    api={studio.api}
                    label="تحميل التسجيل الكامل للاستماع"
                    onPlay={handlePlay}
                />

                {!approved && (
                    <p className="text-muted-foreground text-sm leading-7">
                        استمع إلى التسجيل كاملًا أو راجع كل
                        جملة على حدة قبل الاعتماد.
                    </p>
                )}

                {approved && (
                    <div className="bg-primary-50 text-primary-800 flex items-center gap-3 rounded-2xl p-4">
                        <CheckCircle2 aria-hidden="true" />

                        تم اعتماد التسجيل بنجاح.
                    </div>
                )}
            </section>

            {script ? (
                <section className="studio-panel">
                    <h2 className="heading-card">
                        نص التسجيل
                    </h2>

                    <ol className="space-y-4">
                        {script.sentences.map(
                            (sentence) => (
                                <li
                                    key={sentence.id}
                                    className="studio-sentence"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="heading-label">
                                            الجملة{' '}
                                            {sentence.index + 1}
                                        </span>

                                        <Button
                                            variant="outline"
                                            className="min-h-11"
                                            title={`الاستماع إلى الجملة ${sentence.index + 1}`}
                                            aria-expanded={
                                                activeSentence ===
                                                sentence.id
                                            }
                                            onClick={() =>
                                                setActiveSentence(
                                                    activeSentence ===
                                                        sentence.id
                                                        ? null
                                                        : sentence.id,
                                                )
                                            }
                                        >
                                            {activeSentence ===
                                                sentence.id
                                                ? 'إغلاق المشغّل'
                                                : 'الاستماع'}
                                        </Button>
                                    </div>

                                    <p
                                        lang="ar"
                                        className="studio-sentence-text"
                                    >
                                        {sentence.originalText}
                                    </p>

                                    {activeSentence ===
                                        sentence.id && (
                                            <AudioPlayer
                                                key={`${sentence.id}-${session.audioRevision}`}
                                                api={studio.api}
                                                sentenceId={
                                                    sentence.id
                                                }
                                                label={`تحميل صوت الجملة ${sentence.index + 1}`}
                                                onPlay={handlePlay}
                                            />
                                        )}
                                </li>
                            ),
                        )}
                    </ol>
                </section>
            ) : (
                <Button
                    variant="outline"
                    className="min-h-12"
                    disabled={studio.isPending}
                    onClick={studio.restoreScript}
                >
                    استعادة نص التسجيل
                </Button>
            )}

            <section className="studio-panel">
                {!approved && (
                    <>
                        <h2 className="heading-card">
                            اعتماد التسجيل
                        </h2>

                        <label
                            htmlFor="recording-title"
                            className="font-medium"
                        >
                            عنوان التسجيل — اختياري
                        </label>

                        <Input
                            id="recording-title"
                            className="h-12"
                            value={title}
                            maxLength={120}
                            placeholder="اتركه فارغًا لاستخدام العنوان التلقائي"
                            disabled={studio.isPending}
                            onChange={(event) =>
                                setTitle(event.target.value)
                            }
                        />

                        <ConfirmAction
                            trigger={
                                <Button
                                    className="min-h-13"
                                    disabled={
                                        studio.isPending ||
                                        studio.uncertain ||
                                        !script
                                    }
                                    title="اعتماد النسخة الحالية من التسجيل"
                                >
                                    <CheckCircle2 aria-hidden="true" />

                                    {studio.operation ===
                                        'approve'
                                        ? 'جارٍ الاعتماد...'
                                        : 'اعتماد التسجيل'}
                                </Button>
                            }
                            title="اعتماد التسجيل الصوتي"
                            description="سيتم اعتماد النسخة الحالية وإتاحة تنزيلها. لن تتمكن من تعديلها بعد الاعتماد."
                            confirmLabel="تأكيد الاعتماد"
                            onConfirm={() =>
                                studio.approve(
                                    title.trim() || undefined,
                                )
                            }
                        />
                    </>
                )}

                {history && (
                    <div
                        role="status"
                        className={
                            history.status === 'saved'
                                ? 'bg-primary-50 text-primary-800 rounded-2xl p-4'
                                : 'bg-secondary-100 text-secondary-950 rounded-2xl p-4'
                        }
                    >
                        <p className="leading-7">
                            {history.message}
                        </p>

                        {history.canRetry && (
                            <Button
                                variant="outline"
                                className="mt-3 min-h-11"
                                disabled={
                                    studio.isPending ||
                                    remaining > 0
                                }
                                title="إعادة محاولة حفظ التسجيل في السجل"
                                onClick={() =>
                                    studio.approve(
                                        title.trim() ||
                                        undefined,
                                    )
                                }
                            >
                                <RefreshCw aria-hidden="true" />

                                {remaining > 0
                                    ? `المحاولة بعد ${remaining} ثانية`
                                    : 'إعادة محاولة الحفظ'}
                            </Button>
                        )}
                    </div>
                )}

                {approved && !history && (
                    <p className="text-muted-foreground text-sm leading-7">
                        تم اعتماد التسجيل، لكن تعذّر التحقق
                        من حالة حفظه في السجل.
                    </p>
                )}

                {approved && (
                    <Button
                        className="min-h-14 w-full text-base"
                        disabled={
                            studio.isPending ||
                            studio.uncertain
                        }
                        title="تنزيل التسجيل المعتمد بصيغة MP3"
                        onClick={studio.download}
                    >
                        <Download aria-hidden="true" />

                        {studio.operation === 'download'
                            ? 'جارٍ تجهيز التنزيل...'
                            : 'تنزيل التسجيل MP3'}
                    </Button>
                )}

                {studio.error && (
                    <p role="alert" className="settings-error">
                        {studio.error}
                    </p>
                )}
            </section>
        </div>
    );
}