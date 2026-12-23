'use client';
import { FieldError, fieldProps } from '@/components/shared/field-error';
import { ConfirmAction } from '@/components/shared/confirm-action';

import { useMemo, useState } from 'react';

import { AudioLines, Info, LoaderCircle, Settings2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { type Settings } from '@/features/settings/settings.schema';

import { narrationInputSchema, scriptLength, type GenerationInput } from './studio.schema';

interface ScriptEditorProps {
    settings: Settings;
    voiceName?: string;
    resume?: boolean;
    sourceChanged?: boolean;
    onReplace?: () => void;
    input: GenerationInput;
    limit: number;
    fieldErrors?: Partial<Record<'title' | 'hadeeth' | 'text', string>>;
    pending: boolean;
    onChange: (input: GenerationInput) => void;
    onPreview: () => void;
    onSettings: () => void;
}

export function ScriptEditor({
    settings,
    voiceName,
    resume,
    sourceChanged,
    onReplace,
    input,
    limit,
    fieldErrors,
    pending,
    onChange,
    onPreview,
    onSettings,
}: ScriptEditorProps) {
    const schema = useMemo(() => narrationInputSchema(limit), [limit]);
    const validation = schema.safeParse(input);
    const length = scriptLength(input);
    const [hadeethTouched, setHadeethTouched] = useState(false);
    const issues = validation.error?.issues;
    function message(field: 'title' | 'hadeeth' | 'text') {
        if (field === 'hadeeth' && !input.hadeeth.trim()) {
            return input.hadeeth || hadeethTouched ? 'أدخل نص الحديث.' : undefined;
        }
        if (input[field].length > limit) return `الحد الأقصى للنص هو ${limit} حرفًا.`;
        return issues?.find(({ path }) => path[0] === field)?.message ?? fieldErrors?.[field];
    }
    const titleError = message('title');
    const hadeethError = message('hadeeth');
    const textError = message('text');

    return (
        <section className="studio-panel">
            <div className="section-row">
                <div>
                    <h2 className="heading-card">نص التسجيل</h2>
                </div>

                <Button
                    variant="outline"
                    className="min-h-11"
                    title="إعدادات الصوت"
                    disabled={pending}
                    onClick={onSettings}
                >
                    <Settings2 aria-hidden="true" />
                    إعدادات الصوت
                </Button>
            </div>

            <div className="space-y-2">
                <label className="font-semibold" htmlFor="narration-title">
                    العنوان <span className="field-optional">(اختياري)</span>
                </label>
                <input
                    id="narration-title"
                    className="studio-editor studio-title"
                    dir="rtl"
                    lang="ar"
                    title="عنوان يُقرأ قبل الحديث"
                    placeholder="اكتب عنوان التسجيل"
                    autoComplete="off"
                    spellCheck={false}
                    disabled={pending}
                    value={input.title}
                    {...fieldProps('narration-title', titleError, 'script-counter')}
                    onChange={(event) => onChange({ ...input, title: event.target.value })}
                />
                <FieldError id="narration-title" message={titleError} />
            </div>

            <div className="space-y-2">
                <label className="font-semibold" htmlFor="narration-hadeeth">
                    الحديث الأصلي
                </label>
                {/* <p id="hadeeth-hint" className="text-muted-foreground text-sm leading-7">
                    ألصق الحديث بتشكيله الأصلي. لا حاجة لعلامات الاقتباس. يُقرأ السند والمتن معًا.
                    راجع الحديث بعد استبعاد الترجمة والتخريج.
                </p> */}
                <textarea
                    id="narration-hadeeth"
                    className="studio-editor studio-matn mb-0"
                    dir="rtl"
                    lang="ar"
                    required
                    title="الحديث كما ورد دون تغيير التشكيل"
                    placeholder="ألصق الحديث هنا..."
                    autoComplete="off"
                    spellCheck={false}
                    disabled={pending}
                    value={input.hadeeth}
                    {...fieldProps('narration-hadeeth', hadeethError, 'hadeeth-hint script-counter')}
                    onBlur={() => setHadeethTouched(true)}
                    onChange={(event) => onChange({ ...input, hadeeth: event.target.value })}
                />
                <FieldError id="narration-hadeeth" message={hadeethError} />
            </div>

            <div className="space-y-2">
                <label className="font-semibold" htmlFor="narration-text">
                    النص والشرح <span className="field-optional">(اختياري)</span>
                </label>
                <textarea
                    id="narration-text"
                    dir="rtl"
                    lang="ar"
                    value={input.text}
                    disabled={pending}
                    autoComplete="off"
                    spellCheck={false}
                    title="النص الذي يُقرأ بعد الحديث"
                    {...fieldProps('narration-text', textError, 'script-counter')}
                    placeholder="أضف الشرح أو الخاطرة هنا..."
                    className="studio-editor mb-0"
                    onChange={(event) => onChange({ ...input, text: event.target.value })}
                />
                <FieldError id="narration-text" message={textError} />
                <div className="flex flex-wrap justify-between gap-3 text-sm">
                    <p className="settings-error" aria-live="polite">
                        {issues?.find(({ path }) => path.length === 0)?.message}
                    </p>

                    <p
                        id="script-counter"
                        className={length > limit ? 'text-destructive' : 'text-muted-foreground'}
                    >
                        مجموع الأحرف{' '}
                        <bdi dir="ltr">
                            {length.toLocaleString('ar-EG')} / {limit.toLocaleString('ar-EG')}
                        </bdi>
                    </p>
                </div>
            </div>

            <div className="studio-summary justify-start">
                <span>الصوت المختار:</span>

                <bdi className="font-semibold">
                    {input.voice && input.voice.selectedVoiceId !== settings.selectedVoiceId
                        ? (voiceName ?? input.voice.selectedVoiceId)
                        : (settings.selectedVoiceName ?? settings.selectedVoiceId)}
                </bdi>
            </div>

            <p className="app-note">
                <Info aria-hidden />
                ستراجع النص المُعدّ قبل توليد الصوت.
            </p>

            {sourceChanged && onReplace ? (
                <ConfirmAction
                    trigger={
                        <Button disabled={!validation.success || pending}>
                            استخدام النص الجديد
                        </Button>
                    }
                    title="تغيير النص الأصلي"
                    description="سيُحذف النص المُعدّ وتعديلاته. يمكنك بعدها معاينة النص الجديد."
                    confirmLabel="استبدال المسودة"
                    onConfirm={onReplace}
                />
            ) : (
                <Button
                    className="min-h-14 w-full text-base"
                    disabled={!validation.success || pending}
                    title="مراجعة تفاصيل التسجيل قبل التوليد"
                    onClick={onPreview}
                >
                    {pending ? (
                        <LoaderCircle
                            aria-hidden="true"
                            className="animate-spin motion-reduce:animate-none"
                        />
                    ) : (
                        <AudioLines aria-hidden="true" />
                    )}

                    {pending
                        ? 'جارٍ تجهيز المعاينة...'
                        : resume
                            ? 'العودة للمراجعة'
                            : 'مراجعة التسجيل'}
                </Button>
            )}
        </section>
    );
}
