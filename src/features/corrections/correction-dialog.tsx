'use client';
import {LoaderCircle} from 'lucide-react';

import { useState } from 'react';

import {
    AudioLines,
    BookOpen,
    Sparkles,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { Checkbox } from '@/components/ui/checkbox';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

import type {
    StudioController,
} from '@/hooks/studio/use-studio';

interface CorrectionDialogProps {
    studio: StudioController;
}

export function CorrectionDialog({
    studio,
}: CorrectionDialogProps) {
    const round = studio.correction;

    const [consent, setConsent] = useState(
        round?.allowDictionaryCreation ?? false,
    );

    const [reviewed, setReviewed] = useState(false);

    if (!round) {
        return null;
    }

    const { preview, proposal } = round;

    const requiresCreation =
        preview.dictionary.requiresCreationConfirmation;

    const busy = studio.isPending;

    const canConfirm =
        !busy &&
        !studio.uncertain &&
        (!requiresCreation || consent);

    const canApply =
        !busy &&
        !studio.uncertain &&
        reviewed;

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open && !busy) {
                    studio.dismissCorrection();
                }
            }}
        >
            <DialogContent
                dir="rtl"
                showCloseButton={false}
                className="correction-dialog sm:max-w-xl"
            >
                <DialogHeader><AudioLines aria-hidden/>
                    <DialogTitle className="heading-card">
                        {proposal
                            ? 'مراجعة تصحيحات النطق'
                            : preview.title}
                    </DialogTitle>

                    <DialogDescription>
                        {proposal
                            ? proposal.message
                            : preview.message}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-3 gap-2">
                    {[
                        {
                            label: 'الكلمات',
                            value: preview.selectedWordCount,
                        },
                        {
                            label: 'الجمل المتأثرة',
                            value: preview.affectedSentenceCount,
                        },
                        {
                            label: 'دون تغيير',
                            value: preview.unchangedSentenceCount,
                        },
                    ].map((item) => (
                        <div
                            key={item.label}
                            className="bg-primary-50 flex min-w-0 flex-col items-center gap-2 rounded-xl px-2 py-4 text-center"
                        >
                            <strong className="text-primary-800 text-xl">
                                {item.value.toLocaleString(
                                    'ar-EG',
                                )}
                            </strong>

                            <span className="text-xs leading-6">
                                {item.label}
                            </span>
                        </div>
                    ))}
                </div>

                <p className="text-sm leading-7">
                    الجمل المتأثرة —{' '}
                    {preview.affectedSentenceNumbers
                        .map((number) =>
                            number.toLocaleString('ar-EG'),
                        )
                        .join('، ')}

                    {' من أصل '}

                    {preview.totalSentences.toLocaleString(
                        'ar-EG',
                    )}
                </p>

                {!proposal && (
                    <div className="space-y-3">
                        <h3 className="font-semibold">
                            الكلمات المحددة
                        </h3>

                        <ul className="space-y-3">
                            {preview.selectedWords.map(
                                (word) => (
                                    <li
                                        key={word.wordId}
                                        className="border-border flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                                    >
                                        <span
                                            lang="ar"
                                            className="correction-arabic"
                                        >
                                            {word.text}
                                        </span>

                                        <span className="text-muted-foreground text-sm">
                                            الجملة{' '}
                                            {word.sentenceNumber}
                                            {' — '}
                                            الكلمة{' '}
                                            {word.wordIndex + 1}
                                        </span>
                                    </li>
                                ),
                            )}
                        </ul>
                    </div>
                )}

                {proposal && (
                    <div className="space-y-4">
                        <div className="studio-summary">
                            <span>
                                قواعد النطق المقترحة
                            </span>

                            <strong>
                                {proposal.pronunciationRuleCount}
                            </strong>
                        </div>

                        {proposal.corrections.map((item) => {
                            const target =
                                preview.selectedWords.find(
                                    (word) =>
                                        word.wordId ===
                                        item.wordId,
                                );

                            return (
                                <article
                                    key={item.wordId}
                                    className="border-primary-100 space-y-4 rounded-2xl border p-4"
                                >
                                    <div className="flex flex-wrap justify-between gap-2">
                                        <span className="text-muted-foreground text-sm">
                                            الجملة{' '}
                                            {target?.sentenceNumber}

                                            {' — '}

                                            الكلمة{' '}
                                            {(target?.wordIndex ??
                                                0) + 1}
                                        </span>

                                        <span className="bg-primary-50 text-primary-800 rounded-full px-3 py-1 text-xs">
                                            {item.type ===
                                                'contextual'
                                                ? 'حسب السياق'
                                                : 'قاعدة عامة'}
                                        </span>
                                    </div>

                                    <div className="space-y-1">
                                        <p className="text-muted-foreground text-sm">
                                            الكلمة الأصلية
                                        </p>

                                        <p className="correction-arabic">
                                            {item.originalWord}
                                        </p>
                                    </div>

                                    {item.type ===
                                        'contextual' ? (
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <div className="bg-primary-50 rounded-xl p-3">
                                                <p className="text-sm">
                                                    نطق الوقف
                                                </p>

                                                <p
                                                    dir="auto"
                                                    className="correction-arabic"
                                                >
                                                    {item.waqf}
                                                </p>
                                            </div>

                                            <div className="bg-primary-50 rounded-xl p-3">
                                                <p className="text-sm">
                                                    نطق الوصل
                                                </p>

                                                <p
                                                    dir="auto"
                                                    className="correction-arabic"
                                                >
                                                    {item.wasl}
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-primary-50 rounded-xl p-3">
                                            <p className="text-sm">
                                                النطق المقترح
                                            </p>

                                            <p
                                                dir="auto"
                                                className="correction-arabic"
                                            >
                                                {item.alias}
                                            </p>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}

                <div className="bg-secondary-100 text-secondary-950 space-y-3 rounded-2xl p-4">
                    <div className="flex items-center gap-2">
                        <BookOpen
                            aria-hidden="true"
                            className="size-5"
                        />

                        <strong>قاموس النطق</strong>
                    </div>

                    <p className="text-sm leading-7">
                        {preview.dictionary.message}
                    </p>

                    <p className="text-sm leading-7">
                        {preview.dictionary.futureEffect}
                    </p>
                </div>

                <p className="text-sm leading-7">
                    {preview.usageNotice}
                </p>

                {!proposal && (
                    <p className="text-muted-foreground text-sm leading-7">
                        ستُستخدم خدمة Gemini لاقتراح النطق.
                        ستراجع الاقتراحات قبل تعديل التسجيل
                        أو إعادة توليد الصوت.
                    </p>
                )}

                {!proposal && requiresCreation && (
                    <div className="flex min-h-11 items-start gap-3">
                        <Checkbox
                            id="dictionary-consent"
                            checked={consent}
                            disabled={busy}
                            className="mt-1"
                            onCheckedChange={(value) =>
                                setConsent(value === true)
                            }
                        />

                        <label
                            htmlFor="dictionary-consent"
                            className="cursor-pointer text-sm leading-7"
                        >
                            أوافق على إنشاء قاموس نطق جديد
                            في حساب ElevenLabs عند تطبيق
                            التصحيحات التي تحتاج إليه.
                        </label>
                    </div>
                )}

                {proposal && (
                    <div className="flex min-h-11 items-start gap-3">
                        <Checkbox
                            id="proposal-reviewed"
                            checked={reviewed}
                            disabled={busy}
                            className="mt-1"
                            onCheckedChange={(value) =>
                                setReviewed(value === true)
                            }
                        />

                        <label
                            htmlFor="proposal-reviewed"
                            className="cursor-pointer text-sm leading-7"
                        >
                            راجعت جميع الاقتراحات وأوافق على
                            تطبيقها وإعادة توليد الجمل المتأثرة.
                        </label>
                    </div>
                )}

                {studio.error && (
                    <p role="alert" className="settings-error">
                        {studio.error}
                    </p>
                )}

                {busy && <p role="status" className="flex items-center gap-2 text-sm"><LoaderCircle className="size-4 animate-spin"/>جارٍ تنفيذ الطلب…</p>}<div className="correction-dialog-actions">
                    {proposal ? (
                        <Button
                            className="min-h-12 w-full"
                            disabled={!canApply}
                            title="تطبيق التصحيحات وإعادة توليد الجمل المحددة"
                            onClick={studio.applyCorrection}
                        >
                            <AudioLines aria-hidden="true" />

                            {preview.actions.confirm}
                        </Button>
                    ) : (
                        <Button
                            className="min-h-12 w-full"
                            disabled={!canConfirm}
                            title="طلب اقتراحات النطق من Gemini"
                            onClick={() =>
                                studio.confirmCorrection(
                                    consent,
                                )
                            }
                        >
                            <Sparkles aria-hidden="true" />

                            اقتراح تصحيحات النطق
                        </Button>
                    )}

                    <Button
                        variant="outline"
                        className="min-h-12 w-full"
                        disabled={busy}
                        title="إلغاء التصحيح والاحتفاظ بالتسجيل"
                        onClick={studio.dismissCorrection}
                    >
                        {preview.actions.cancel}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
