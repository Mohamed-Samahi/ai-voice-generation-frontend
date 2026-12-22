'use client';
import {Spinner} from '@/components/ui/spinner';

import {
    AudioLines,
    X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
    MAX_CORRECTION_WORDS,
} from './correction.schema';

interface CorrectionToolbarProps {
    selectedCount: number;

    affectedCount: number;

    pending: boolean;

    onClear: () => void;

    onPreview: () => void;
}

export function CorrectionToolbar({
    selectedCount,
    affectedCount,
    pending,
    onClear,
    onPreview,
}: CorrectionToolbarProps) {
    if (!selectedCount) {
        return null;
    }

    return (
        <div className="correction-toolbar">
            <div
                role="status"
                aria-live="polite"
                className="flex min-w-0 flex-wrap items-center justify-between gap-3"
            >
                <div className="space-y-1">
                    <p className="text-primary-950 font-semibold">
                        الكلمات المحددة —{' '}
                        {selectedCount.toLocaleString('ar-EG')}
                    </p>

                    <p className="text-muted-foreground text-sm">
                        الجمل المتأثرة —{' '}
                        {affectedCount.toLocaleString('ar-EG')}
                    </p>
                </div>

                <Button
                    variant="ghost"
                    className="min-h-11"
                    disabled={pending}
                    title="إلغاء تحديد جميع الكلمات"
                    onClick={onClear}
                >
                    <X aria-hidden="true" />

                    إلغاء التحديد
                </Button>
            </div>

            {selectedCount === MAX_CORRECTION_WORDS && (
                <p className="text-sm leading-7">
                    وصلت إلى الحد الأقصى للتصحيح في هذه
                    الدفعة.
                </p>
            )}

            <Button
                className="min-h-12 w-full"
                title="مراجعة الكلمات والجمل المتأثرة"
                disabled={pending}
                onClick={onPreview}
            >
                {pending?<Spinner/>:<AudioLines aria-hidden="true" />}

                {pending
                    ? 'جارٍ تجهيز المعاينة...'
                    : 'مراجعة التصحيحات'}
            </Button>
        </div>
    );
}
