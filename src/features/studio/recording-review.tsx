'use client';

import {
    useMemo,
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

import {
    CorrectionWords,
} from '@/features/corrections/correction-words';

import {
    CorrectionToolbar,
} from '@/features/corrections/correction-toolbar';

import {
    CorrectionDialog,
} from '@/features/corrections/correction-dialog';

import {
    MAX_CORRECTION_WORDS,
} from '@/features/corrections/correction.schema';

import {
    GenerationProgress,
} from './generation-progress';

interface RecordingReviewProps {
    initialTitle?: string;
    studio: StudioController;
    onSettings: () => void;
}

export function RecordingReview({
    initialTitle = '',
    studio,
    onSettings,
}: RecordingReviewProps) {
    const [title, setTitle] = useState(initialTitle);

    const [activeSentence, setActiveSentence] =
        useState<string | null>(null);

    const playingRef =
        useRef<HTMLAudioElement | null>(null);

    const history = studio.approval?.history;

    const remaining = useRetryDelay(history?.retryAt);

    const { session, script } = studio;

    const selectedIds = useMemo(
        () => new Set(studio.selectedWordIds),
        [studio.selectedWordIds],
    );

    const affectedCount = useMemo(() => {
        if (!script || selectedIds.size === 0) {
            return 0;
        }

        return script.sentences.filter((sentence) =>
            sentence.words.some((word) =>
                selectedIds.has(word.id),
            ),
        ).length;
    }, [script, selectedIds]);

    const correctionRunning =
        studio.operation === 'correction-confirm' ||
        studio.operation === 'correction-apply' ||
        (
            studio.operation === 'retry' &&
            Boolean(studio.correction)
        ) ||
        (
            session?.status === 'processing' &&
            Boolean(studio.correction)
        );

    const correctionRecovery =
        Boolean(studio.correction) &&
        (
            Boolean(session?.failure) ||
            studio.uncertain ||
            correctionRunning
        );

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

            {correctionRecovery && (
                <div className="space-y-4">
                    <GenerationProgress
                        key={session.failure?.id ?? 'correction'}
                        studio={studio}
                        onSettings={onSettings}
                    />

                    {!studio.isPending &&
                        !studio.uncertain &&
                        session.status === 'reviewing' && (
                            <Button
                                variant="outline"
                                className="min-h-12 w-full"
                                title="إلغاء التصحيح والاحتفاظ بالصوت السابق"
                                onClick={studio.dismissCorrection}
                            >
                                الاحتفاظ بالتسجيل السابق
                            </Button>
                        )}
                </div>
            )}

            {studio.correction &&
                !correctionRecovery && (
                    <CorrectionDialog
                        key={
                            studio.correction.preview.confirmationId
                        }
                        studio={studio}
                    />
                )}

            {script ? (
                <section className="studio-panel">
                    <div className="space-y-2">
                        <h2 className="heading-card">
                            نص التسجيل
                        </h2>

                        {!approved && (
                            <p className="text-muted-foreground text-sm leading-7">
                                اضغط على الكلمات التي تحتاج إلى
                                تصحيح النطق. يمكنك تحديد أكثر من
                                كلمة في جمل مختلفة.
                            </p>
                        )}
                    </div>

                    <ol className="space-y-4">
                        {script.sentences.map((sentence) => (
                            <li
                                key={sentence.id}
                                className="studio-sentence"
                                data-sentence-id={sentence.id}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="heading-label">
                                        الجملة {sentence.index + 1}
                                    </span>

                                    <Button
                                        variant="outline"
                                        className="min-h-11"
                                        title={`الاستماع إلى الجملة ${sentence.index + 1}`}
                                        aria-label={`الاستماع إلى الجملة ${sentence.index + 1}`}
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
                                        {activeSentence === sentence.id
                                            ? 'إغلاق المشغّل'
                                            : 'الاستماع'}
                                    </Button>
                                </div>

                                {approved ? (
                                    <p
                                        lang="ar"
                                        className="studio-sentence-text"
                                    >
                                        {sentence.originalText}
                                    </p>
                                ) : (
                                    <CorrectionWords
                                        sentence={sentence}
                                        selectedIds={selectedIds}
                                        disabled={
                                            studio.isPending ||
                                            Boolean(studio.correction) ||
                                            studio.uncertain
                                        }
                                        selectionLimitReached={
                                            selectedIds.size >=
                                            MAX_CORRECTION_WORDS
                                        }
                                        onToggle={studio.toggleWord}
                                    />
                                )}

                                {activeSentence === sentence.id && (
                                    <AudioPlayer
                                        key={`${sentence.id}-${studio.clipRevisions[sentence.id] ?? 0}`}
                                        api={studio.api}
                                        sentenceId={sentence.id}
                                        label={`تحميل صوت الجملة ${sentence.index + 1}`}
                                        onPlay={handlePlay}
                                    />
                                )}
                            </li>
                        ))}
                    </ol>

                    {!approved &&
                        !studio.correction && (
                            <CorrectionToolbar
                                selectedCount={selectedIds.size}
                                affectedCount={affectedCount}
                                pending={studio.isPending}
                                onClear={studio.clearSelection}
                                onPreview={
                                    studio.requestCorrectionPreview
                                }
                            />
                        )}

                    {studio.error &&
                        !studio.correction &&
                        selectedIds.size > 0 && (
                            <p role="alert" className="settings-error">
                                {studio.error}
                            </p>
                        )}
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

                        {selectedIds.size > 0 && (
                            <p className="text-muted-foreground text-sm leading-7">
                                أكمل تصحيح الكلمات المحددة أو ألغِ تحديدها
                                قبل اعتماد التسجيل.
                            </p>
                        )}

                        <ConfirmAction
                            trigger={
                                <Button
                                    className="min-h-13"
                                    disabled={
                                        studio.isPending ||
                                        studio.uncertain ||
                                        !script ||
                                        Boolean(studio.correction) ||
                                        Boolean(session.failure) ||
                                        selectedIds.size > 0 ||
                                        session.status !== 'reviewing'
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

                {approved &&
                    (!history || history.status === 'pending') && (
                        <div className="bg-secondary-100 text-secondary-950 flex flex-col gap-3 rounded-2xl p-4">
                            {!history && (
                                <p
                                    role="status"
                                    className="text-sm leading-7"
                                >
                                    تم اعتماد التسجيل. يمكنك التحقق
                                    من حالة حفظه في السجل أو تنزيله الآن.
                                </p>
                            )}

                            <Button
                                variant="outline"
                                className="min-h-11 w-full sm:w-fit"
                                disabled={
                                    studio.isPending ||
                                    studio.uncertain
                                }
                                onClick={studio.checkHistory}
                                title="التحقق من حالة حفظ التسجيل"
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    className={
                                        studio.operation === 'history'
                                            ? 'motion-safe:animate-spin'
                                            : undefined
                                    }
                                />

                                {studio.operation === 'history'
                                    ? 'جارٍ التحقق...'
                                    : 'التحقق من حالة الحفظ'}
                            </Button>
                        </div>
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

                {studio.error &&
                    !studio.correction &&
                    selectedIds.size === 0 && (
                        <p role="alert" className="settings-error">
                            {studio.error}
                        </p>
                    )}
            </section>
        </div>
    );
}
