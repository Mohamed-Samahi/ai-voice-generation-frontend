'use client';

import { useState } from 'react';

import {
    CircleAlert,
    LoaderCircle,
    RefreshCw,
    Settings2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { Checkbox } from '@/components/ui/checkbox';

import {
    useRetryDelay,
} from '@/hooks/studio/use-retry-delay';

import type {
    StudioController,
} from '@/hooks/studio/use-studio';

interface GenerationProgressProps {
    studio: StudioController;
    onSettings: () => void;
}

export function GenerationProgress({
    studio,
    onSettings,
}: GenerationProgressProps) {
    const [checked, setChecked] = useState(false);

    const failure = studio.session?.failure;

    const progress = studio.progress;

    const remaining = useRetryDelay(
        Math.max(
            studio.retryAt ?? 0,
            failure?.retryAt ?? 0,
        ),
    );

    const requiresReview =
        failure?.recovery === 'review';

    const requiresFix =
        failure?.recovery === 'fix';

    const inactive =
        !studio.isPending &&
        !studio.uncertain;

    const canRetry =
        failure &&
        failure.recovery !== 'stop' &&
        (
            failure.retryable ||
            requiresReview ||
            requiresFix
        );

    return (
        <section className="studio-panel">
            <div className="flex items-center gap-3">
                <span className="settings-icon">
                    {failure ? (
                        <CircleAlert aria-hidden="true" />
                    ) : (
                        <LoaderCircle
                            aria-hidden="true"
                            className={
                                studio.isPending
                                    ? 'animate-spin motion-reduce:animate-none'
                                    : undefined
                            }
                        />
                    )}
                </span>

                <h2 className="heading-card">
                    {failure
                        ? 'توقّفت عملية التوليد'
                        : 'تجهيز التسجيل الصوتي'}
                </h2>
            </div>

            <div
                role="status"
                aria-live="polite"
                className="space-y-3"
            >
                {!failure && (
                    <p className="body-text">
                        {progress?.message ??
                            'جارٍ تجهيز التسجيل...'}
                    </p>
                )}

                {progress?.sentenceNumber != null && (
                    <p className="text-primary-700 font-medium">
                        الجملة {progress.sentenceNumber}
                        {' من '}
                        {progress.totalSentences}
                    </p>
                )}

                {studio.session &&
                    studio.session.completedSentences > 0 && (
                        <p className="text-muted-foreground text-sm">
                            المقاطع المكتملة —{' '}
                            {studio.session.completedSentences}
                        </p>
                    )}
            </div>

            {studio.streamLost && (
                <p className="text-muted-foreground text-sm leading-7">
                    انقطع تحديث التقدّم المباشر.
                    قد تستمر العملية على الخادم.
                </p>
            )}

            {(failure || studio.error) && (
                <p role="alert" className="settings-error">
                    {studio.error ?? failure?.message}
                </p>
            )}

            {requiresFix && (
                <Button
                    variant="outline"
                    className="min-h-12"
                    title="مراجعة إعدادات الحساب دون مغادرة التسجيل"
                    disabled={studio.isPending}
                    onClick={onSettings}
                >
                    <Settings2 aria-hidden="true" />

                    مراجعة الإعدادات
                </Button>
            )}

            {(requiresReview || requiresFix) && (
                <div className="flex min-h-11 items-center gap-3">
                    <Checkbox
                        id="recovery-confirmation"
                        checked={checked}
                        onCheckedChange={(value) =>
                            setChecked(value === true)
                        }
                    />

                    <label
                        htmlFor="recovery-confirmation"
                        className="cursor-pointer text-sm leading-7"
                    >
                        {requiresReview
                            ? 'راجعت استخدام الرصيد وأوافق على إعادة المحاولة.'
                            : 'تحققت من سبب المشكلة وعالجته.'}
                    </label>
                </div>
            )}

            {canRetry && (
                <Button
                    className="min-h-12"
                    title="استئناف العملية من نقطة التوقف"
                    disabled={
                        !inactive ||
                        remaining > 0 ||
                        (
                            (requiresReview || requiresFix) &&
                            !checked
                        )
                    }
                    onClick={() => studio.retry(checked)}
                >
                    <RefreshCw aria-hidden="true" />

                    {remaining > 0
                        ? `إعادة المحاولة بعد ${remaining} ثانية`
                        : 'استئناف العملية'}
                </Button>
            )}

            {inactive &&
                studio.session?.status === 'prepared' && (
                    <Button
                        className="min-h-12"
                        onClick={
                            studio.script
                                ? studio.continueAudio
                                : studio.restoreScript
                        }
                    >
                        {studio.script
                            ? 'متابعة توليد الصوت'
                            : 'استعادة النص المُجهّز'}
                    </Button>
                )}

            {!studio.isPending && (
                <Button
                    variant="outline"
                    className="min-h-11"
                    title="قراءة آخر حالة للتسجيل من الخادم"
                    onClick={studio.refresh}
                >
                    تحديث حالة التسجيل
                </Button>
            )}

            {studio.isPending && (
                <p className="text-muted-foreground text-sm leading-7">
                    يُرجى إبقاء الصفحة مفتوحة حتى اكتمال
                    العملية.
                </p>
            )}
        </section>
    );
}