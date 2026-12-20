'use client';

import {
    AudioLines,
    ShieldCheck,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

import type {
    GenerationPreview,
} from './studio.schema';

interface GenerationPreviewDialogProps {
    preview: GenerationPreview;
    pending: boolean;
    error: string | null;
    onConfirm: () => void;
    onDismiss: () => void;
}

export function GenerationPreviewDialog({
    preview,
    pending,
    error,
    onConfirm,
    onDismiss,
}: GenerationPreviewDialogProps) {
    const counts = [
        {
            label: 'الكلمات',
            value: preview.counts.words,
        },
        {
            label: 'الأحرف',
            value: preview.counts.characters,
        },
        {
            label: 'الجمل',
            value: preview.counts.sentences,
        },
    ];

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open && !pending) {
                    onDismiss();
                }
            }}
        >
            <DialogContent
                dir="rtl"
                showCloseButton={false}
                className="max-h-[90dvh] overflow-y-auto rounded-3xl p-5 sm:max-w-lg sm:p-7"
            >
                <DialogHeader>
                    <DialogTitle className="heading-card">
                        {preview.title}
                    </DialogTitle>

                    <DialogDescription>
                        راجع تفاصيل التسجيل قبل بدء التوليد.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-3 gap-2">
                    {counts.map((item) => (
                        <div
                            key={item.label}
                            className="bg-primary-50 flex min-w-0 flex-col items-center gap-2 rounded-2xl px-2 py-4"
                        >
                            <strong className="text-primary-800 text-xl">
                                {item.value.toLocaleString(
                                    'ar-EG',
                                )}
                            </strong>

                            <span className="text-xs">
                                {item.label}
                            </span>
                        </div>
                    ))}
                </div>

                <dl className="space-y-3">
                    <div className="studio-summary">
                        <dt>الصوت</dt>

                        <dd>
                            <bdi>
                                {preview.voice.name ??
                                    preview.voice.id}
                            </bdi>
                        </dd>
                    </div>

                    <div className="studio-summary">
                        <dt>أسلوب الإلقاء</dt>

                        <dd>
                            {preview.deliveryStyle.label}
                        </dd>
                    </div>

                    <div className="studio-summary">
                        <dt>قاموس النطق</dt>

                        <dd>
                            {preview.dictionary.enabled
                                ? 'مفعّل'
                                : 'بدون قاموس'}
                        </dd>
                    </div>

                    <div className="studio-summary">
                        <dt>ثبات الصوت</dt>

                        <dd dir="ltr">
                            {Math.round(
                                preview.voice.settings
                                    .stability * 100,
                            )}
                            %
                        </dd>
                    </div>

                    <div className="studio-summary">
                        <dt>التشابه</dt>

                        <dd dir="ltr">
                            {Math.round(
                                preview.voice.settings
                                    .similarity_boost * 100,
                            )}
                            %
                        </dd>
                    </div>
                </dl>

                {preview.requiredTags.length > 0 && (
                    <div className="space-y-2">
                        <h3 className="font-medium">
                            التوجيهات المطلوبة
                        </h3>

                        <div className="flex flex-wrap gap-2">
                            {preview.requiredTags.map(
                                (tag) => (
                                    <bdi
                                        key={tag.id}
                                        dir="ltr"
                                        className="bg-primary-50 text-primary-800 rounded-full px-3 py-2 text-sm"
                                    >
                                        [{tag.label}]
                                    </bdi>
                                ),
                            )}
                        </div>
                    </div>
                )}

                <div className="bg-secondary-100 text-secondary-950 flex items-start gap-3 rounded-2xl p-4">
                    <ShieldCheck
                        aria-hidden="true"
                        className="mt-1 size-5 shrink-0"
                    />

                    <p className="text-sm leading-7">
                        {preview.usageNotice}
                    </p>
                </div>

                {error && (
                    <p role="alert" className="settings-error">
                        {error}
                    </p>
                )}

                <div className="flex flex-col gap-3">
                    <Button
                        className="min-h-13 w-full text-base"
                        disabled={pending}
                        title="تأكيد التوليد واستخدام رصيد الحساب"
                        onClick={onConfirm}
                    >
                        <AudioLines aria-hidden="true" />

                        {preview.actions.confirm}
                    </Button>

                    <Button
                        variant="outline"
                        className="min-h-12"
                        disabled={pending}
                        onClick={onDismiss}
                    >
                        {preview.actions.cancel}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}