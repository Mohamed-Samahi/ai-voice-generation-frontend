'use client';
import { LoaderCircle } from 'lucide-react';

import { useState } from 'react';

import { AudioLines, BookOpen, Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FieldError, fieldProps } from '@/components/shared/field-error';
import type { PronunciationCorrection, PronunciationEdit } from './correction.schema';

import { Checkbox } from '@/components/ui/checkbox';

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

import type { StudioController } from '@/hooks/studio/use-studio';

type PronunciationField = 'alias' | 'waqf' | 'wasl';
type Draft = Partial<Record<PronunciationField, string>>;

function pronunciationError(value: string) {
    const text = value.trim();
    if (!text) return 'أدخل النطق المقترح.';
    if (text.length > 128 || text.split(' ').length > 5) return 'الحد الأقصى ٥ كلمات و١٢٨ حرفًا.';
    if (
        !/^[\p{Script=Arabic}\p{Script=Latin}\p{M}ʿʾˤ '’.-]+$/u.test(text) ||
        !/\p{L}/u.test(text) || /[\p{N}\p{C}]| {2,}|\.{2,}|^\.|\.$/u.test(text)
    ) return 'اكتب النطق بالعربية أو بالحروف اللاتينية دون أرقام أو توجيهات.';
}

function review(item: PronunciationCorrection, drafts: Map<string, Draft>) {
    const key = item.originalWord.normalize('NFC');
    const draft = drafts.get(key);
    const { wordId } = item;
    const errors: Draft = {};
    let edit: PronunciationEdit | undefined;
    const fields: { name: PronunciationField; label: string; value: string }[] = [];
    if (item.type === 'general') {
        const value = draft?.alias ?? item.alias;
        const alias = value.trim();
        fields.push({ name: 'alias', label: 'النطق المقترح', value });
        errors.alias = pronunciationError(value);
        if (alias.normalize('NFC') === key) errors.alias = 'اختر نطقًا مختلفًا عن الكلمة الأصلية.';
        if (alias !== item.alias) edit = { wordId, alias };
    } else {
        const stop = draft?.waqf ?? item.waqf;
        const join = draft?.wasl ?? item.wasl;
        fields.push(
            { name: 'waqf', label: 'نطق الوقف', value: stop },
            { name: 'wasl', label: 'نطق الوصل', value: join },
        );
        const waqf = stop.trim();
        const wasl = join.trim();
        errors.waqf = pronunciationError(stop);
        errors.wasl = pronunciationError(join);
        if (waqf && waqf.normalize('NFC') === wasl.normalize('NFC')) {
            errors.wasl = 'يجب أن يختلف نطق الوصل عن نطق الوقف.';
        }
        if (waqf !== item.waqf || wasl !== item.wasl) edit = { wordId, waqf, wasl };
    }
    return { item, key, fields, errors, edit };
}

interface CorrectionDialogProps {
    studio: StudioController;
}

export function CorrectionDialog({ studio }: CorrectionDialogProps) {
    const round = studio.correction;

    const [consent, setConsent] = useState(round?.allowDictionaryCreation ?? false);

    const [reviewed, setReviewed] = useState(false);
    const [drafts, setDrafts] = useState(() => new Map<string, Draft>());

    if (!round) {
        return null;
    }

    const { preview, proposal } = round;

    const requiresCreation = preview.dictionary.requiresCreationConfirmation;

    const busy = studio.isPending;

    const canConfirm = !busy && !studio.uncertain && (!requiresCreation || consent);

    const rows = proposal?.corrections.map(item => review(item, drafts)) ?? [];
    const edits = new Map<string, PronunciationEdit>();
    for (const row of rows) {
        if (row.edit && !edits.has(row.key)) edits.set(row.key, row.edit);
    }
    const invalid = rows.some(row => Object.values(row.errors).some(Boolean));
    const canApply = !busy && !studio.uncertain && reviewed && !invalid;

    function update(key: string, field?: PronunciationField, value = '') {
        setReviewed(false);
        setDrafts(previous => {
            const next = new Map(previous);
            if (field) next.set(key, { ...previous.get(key), [field]: value });
            else next.delete(key);
            return next;
        });
    }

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

                className="correction-dialog sm:max-w-xl"
            >
                <DialogHeader>
                    <AudioLines aria-hidden />
                    <DialogTitle className="heading-card">
                        {proposal ? 'مراجعة تصحيحات النطق' : preview.title}
                    </DialogTitle>

                    <DialogDescription>
                        {proposal ? proposal.message : preview.message}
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
                                {item.value.toLocaleString('ar-EG')}
                            </strong>

                            <span className="text-xs leading-6">{item.label}</span>
                        </div>
                    ))}
                </div>

                <p className="text-sm leading-7">
                    الجمل المتأثرة —{' '}
                    {preview.affectedSentenceNumbers
                        .map((number) => number.toLocaleString('ar-EG'))
                        .join('، ')}
                    {' من أصل '}
                    {preview.totalSentences.toLocaleString('ar-EG')}
                </p>

                {!proposal && (
                    <div className="space-y-3">
                        <h3 className="font-semibold">الكلمات المحددة</h3>

                        <ul className="space-y-3">
                            {preview.selectedWords.map((word) => (
                                <li
                                    key={word.wordId}
                                    className="border-border flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
                                >
                                    <span lang="ar" className="correction-arabic">
                                        {word.text}
                                    </span>

                                    <span className="text-muted-foreground text-sm">
                                        الجملة {word.sentenceNumber}
                                        {' — '}
                                        الكلمة {word.wordIndex + 1}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {proposal && (
                    <div className="space-y-4">
                        <div className="studio-summary">
                            <span>قواعد النطق المقترحة</span>

                            <strong>{proposal.pronunciationRuleCount}</strong>
                        </div>

                        <p className="text-muted-foreground text-sm leading-7">
                            يمكنك تعديل النطق قبل التطبيق. يسري التعديل على المواضع المحددة للكلمة نفسها بالتشكيل نفسه.
                        </p>

                        {rows.map(({ item, key, fields, errors }) => {
                            const target = preview.selectedWords.find(
                                (word) => word.wordId === item.wordId,
                            );

                            return (
                                <article
                                    key={item.wordId}
                                    className="border-primary-100 space-y-4 rounded-2xl border p-4"
                                >
                                    <div className="flex flex-wrap justify-between gap-2">
                                        <span className="text-muted-foreground text-sm">
                                            الجملة {target?.sentenceNumber}
                                            {' — '}
                                            الكلمة {(target?.wordIndex ?? 0) + 1}
                                        </span>

                                        <span className="bg-primary-50 text-primary-800 rounded-full px-3 py-1 text-xs">
                                            {item.type === 'contextual'
                                                ? 'حسب السياق'
                                                : 'قاعدة عامة'}
                                        </span>
                                    </div>

                                    <div className="space-y-1">
                                        <p className="text-muted-foreground text-sm">
                                            الكلمة الأصلية
                                        </p>

                                        <p className="correction-arabic">{item.originalWord}</p>
                                    </div>

                                    <div className={item.type === 'contextual'
                                        ? 'grid grid-cols-1 gap-3 sm:grid-cols-2'
                                        : undefined}>
                                        {fields.map(({ name, label, value }) => {
                                            const id = `pronunciation-${item.wordId}-${name}`;
                                            return (
                                                <div key={name} className="bg-primary-50 min-w-0 space-y-2 rounded-xl p-3">
                                                    <label className="text-sm" htmlFor={id}>{label}</label>
                                                    <Input
                                                        id={id}
                                                        dir="auto"
                                                        className="correction-arabic h-12 bg-white"
                                                        value={value}
                                                        disabled={busy || studio.uncertain}
                                                        autoComplete="off"
                                                        spellCheck={false}
                                                        {...fieldProps(id, errors[name])}
                                                        onChange={event => update(key, name, event.target.value)}
                                                    />
                                                    <FieldError id={id} message={errors[name]} />
                                                </div>
                                            );
                                        })}
                                    </div>
                                    {drafts.has(key) && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={busy || studio.uncertain}
                                            onClick={() => update(key)}
                                        >
                                            استعادة الاقتراح
                                        </Button>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}

                <div className="bg-secondary-100 text-secondary-950 space-y-3 rounded-2xl p-4">
                    <div className="flex items-center gap-2">
                        <BookOpen aria-hidden="true" className="size-5" />

                        <strong>قاموس النطق</strong>
                    </div>

                    <p className="text-sm leading-7">{preview.dictionary.message}</p>

                    <p className="text-sm leading-7">{preview.dictionary.futureEffect}</p>
                </div>

                <p className="text-sm leading-7">{preview.usageNotice}</p>

                {!proposal && (
                    <p className="text-muted-foreground text-sm leading-7">
                        ستُستخدم خدمة Gemini لاقتراح النطق. ستراجع الاقتراحات قبل تعديل التسجيل أو
                        إعادة توليد الصوت.
                    </p>
                )}

                {!proposal && requiresCreation && (
                    <div className="flex min-h-11 items-start gap-3">
                        <Checkbox
                            id="dictionary-consent"
                            checked={consent}
                            disabled={busy}
                            className="mt-1"
                            onCheckedChange={(value) => setConsent(value === true)}
                        />

                        <label
                            htmlFor="dictionary-consent"
                            className="cursor-pointer text-sm leading-7"
                        >
                            أوافق على إنشاء قاموس نطق جديد في حساب ElevenLabs عند تطبيق التصحيحات
                            التي تحتاج إليه.
                        </label>
                    </div>
                )}

                {proposal && (
                    <div className="flex min-h-11 items-start gap-3">
                        <Checkbox
                            id="proposal-reviewed"
                            checked={reviewed}
                            disabled={busy || invalid || studio.uncertain}
                            className="mt-1"
                            onCheckedChange={(value) => setReviewed(value === true)}
                        />

                        <label
                            htmlFor="proposal-reviewed"
                            className="cursor-pointer text-sm leading-7"
                        >
                            راجعت جميع الاقتراحات وأوافق على تطبيقها وإعادة توليد الجمل المتأثرة.
                        </label>
                    </div>
                )}

                {studio.error && (
                    <p role="alert" className="settings-error">
                        {studio.error}
                    </p>
                )}

                {busy && (
                    <p role="status" className="flex items-center gap-2 text-sm">
                        <LoaderCircle className="size-4 animate-spin" />
                        جارٍ تنفيذ الطلب…
                    </p>
                )}
                <div className="correction-dialog-actions">
                    {proposal ? (
                        <Button
                            className="min-h-12 w-full"
                            disabled={!canApply}
                            title="تطبيق التصحيحات وإعادة توليد الجمل المحددة"
                            onClick={() => studio.applyCorrection([...edits.values()])}
                        >
                            <AudioLines aria-hidden="true" />

                            {preview.actions.confirm}
                        </Button>
                    ) : (
                        <Button
                            className="min-h-12 w-full"
                            disabled={!canConfirm}
                            title="طلب اقتراحات النطق من Gemini"
                            onClick={() => studio.confirmCorrection(consent)}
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
