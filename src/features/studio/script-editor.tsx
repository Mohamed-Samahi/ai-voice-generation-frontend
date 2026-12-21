'use client';

import { useMemo } from 'react';

import {
    AudioLines,
    ChevronDown,
    LoaderCircle,
    Settings2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import {
    deliveryStyleSchema,
    type Settings,
} from '@/features/settings/settings.schema';

import {
    narrationInputSchema,
    scriptLength,
    type GenerationInput,
} from './studio.schema';

interface ScriptEditorProps {
    settings: Settings;
    input: GenerationInput;
    limit: number;
    pending: boolean;
    onChange: (input: GenerationInput) => void;
    onPreview: () => void;
    onSettings: () => void;
}

export function ScriptEditor({
    settings,
    input,
    limit,
    pending,
    onChange,
    onPreview,
    onSettings,
}: ScriptEditorProps) {
    const tags = [
        ...settings.builtInTags,
        ...settings.personalTags,
    ];

    const schema = useMemo(() => narrationInputSchema(limit), [limit]);
    const validation = schema.safeParse(input);
    const length = scriptLength(input);
    const issue = validation.error?.issues.find(({ path }) =>
        path[0] !== 'hadeeth' || input.hadeeth.length > 0,
    );

    function toggleTag(id: string) {
        const selected = input.requiredTagIds.includes(id);

        onChange({
            ...input,

            requiredTagIds: selected
                ? input.requiredTagIds.filter(
                    (tagId) => tagId !== id,
                )
                : [...input.requiredTagIds, id],
        });
    }

    return (
        <section className="studio-panel">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="heading-card">
                        نص التسجيل
                    </h2>

                    <p className="text-muted-foreground mt-1 text-sm leading-7">
                        افصل الحديث عن الشرح لحفظ تشكيل الحديث كما كتبته.
                    </p>
                </div>

                <Button
                    variant="outline"
                    className="min-h-11"
                    title="إعدادات الصوت والحساب"
                    disabled={pending}
                    onClick={onSettings}
                >
                    <Settings2 aria-hidden="true" />

                    إعدادات الصوت
                </Button>
            </div>

            <div className="space-y-2">
                <label className="font-semibold" htmlFor="narration-title">
                    العنوان <span className="text-muted-foreground text-sm">(اختياري)</span>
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
                    aria-invalid={issue?.path[0] === 'title'}
                    aria-describedby="script-counter script-validation"
                    onChange={event => onChange({ ...input, title: event.target.value })}
                />
            </div>

            <div className="space-y-2">
                <label className="font-semibold" htmlFor="narration-hadeeth">
                    الحديث الأصلي
                </label>
                <p id="hadeeth-hint" className="text-muted-foreground text-sm leading-7">
                    ألصق الحديث بتشكيله الأصلي. لا حاجة لعلامات الاقتباس.
                    يُقرأ السند والمتن معًا. راجع الحديث بعد استبعاد الترجمة والتخريج.
                </p>
                <textarea
                    id="narration-hadeeth"
                    className="studio-editor studio-matn"
                    dir="rtl"
                    lang="ar"
                    required
                    title="الحديث كما ورد دون تغيير التشكيل"
                    placeholder="ألصق الحديث هنا..."
                    autoComplete="off"
                    spellCheck={false}
                    disabled={pending}
                    value={input.hadeeth}
                    aria-invalid={issue?.path[0] === 'hadeeth'}
                    aria-describedby="hadeeth-hint script-counter script-validation"
                    onChange={event => onChange({ ...input, hadeeth: event.target.value })}
                />
            </div>

            <div className="space-y-2">
                <label className="font-semibold" htmlFor="narration-text">
                    النص والشرح <span className="text-muted-foreground text-sm">(اختياري)</span>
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
                    aria-invalid={issue?.path[0] === 'text'}
                    aria-describedby="script-counter script-validation"
                    placeholder="أضف الشرح أو الخاطرة هنا..."
                    className="studio-editor"
                    onChange={event => onChange({ ...input, text: event.target.value })}
                />
                <div className="flex flex-wrap justify-between gap-3 text-sm">
                    <p id="script-counter" className={length > limit ? 'text-destructive' : 'text-muted-foreground'}>
                        مجموع الأحرف{' '}
                        <bdi dir="ltr">
                            {length.toLocaleString('ar-EG')} / {limit.toLocaleString('ar-EG')}
                        </bdi>
                    </p>
                    <p id="script-validation" className="settings-error" aria-live="polite">
                        {length > limit
                            ? 'تجاوز مجموع الحقول الحد المسموح به للتسجيل.'
                            : issue?.message}
                    </p>
                </div>
            </div>

            <div className="space-y-3">
                <label
                    htmlFor="studio-style"
                    className="font-semibold"
                >
                    أسلوب الإلقاء
                </label>

                <select
                    id="studio-style"
                    title="اختيار أسلوب الإلقاء لهذا التسجيل"
                    className="settings-select"
                    disabled={pending}
                    value={input.deliveryStyle}
                    onChange={(event) =>
                        onChange({
                            ...input,

                            deliveryStyle:
                                deliveryStyleSchema.parse(
                                    event.target.value,
                                ),
                        })
                    }
                >
                    {settings.deliveryStyles.map((style) => (
                        <option
                            key={style.id}
                            value={style.id}
                        >
                            {style.label}
                        </option>
                    ))}
                </select>
            </div>

            <details className="border-border rounded-2xl border p-4">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-medium">
                    <span>
                        توجيهات الإلقاء
                        {' '}
                        ({input.requiredTagIds.length})
                    </span>

                    <ChevronDown
                        aria-hidden="true"
                        className="size-5"
                    />
                </summary>

                <p className="text-muted-foreground py-3 text-sm leading-7">
                    اختر التوجيهات المطلوب تضمينها في
                    التسجيل. سيُحدّد النظام مواضعها المناسبة
                    تلقائيًا.
                </p>

                <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => {
                        const selected =
                            input.requiredTagIds.includes(
                                tag.id,
                            );

                        return (
                            <Button
                                key={tag.id}
                                variant={
                                    selected
                                        ? 'default'
                                        : 'outline'
                                }
                                className="min-h-11"
                                disabled={pending}
                                aria-pressed={selected}
                                title={`توجيه ${tag.label}`}
                                onClick={() =>
                                    toggleTag(tag.id)
                                }
                            >
                                <bdi dir="ltr">
                                    [{tag.label}]
                                </bdi>
                            </Button>
                        );
                    })}
                </div>

                {input.requiredTagIds.length > 0 && (
                    <Button
                        variant="ghost"
                        className="mt-3 min-h-11"
                        disabled={pending}
                        onClick={() =>
                            onChange({
                                ...input,
                                requiredTagIds: [],
                            })
                        }
                    >
                        إلغاء جميع التوجيهات
                    </Button>
                )}
            </details>

            <div className="studio-summary">
                <span>
                    الصوت المختار
                </span>

                <bdi className="font-semibold">
                    {settings.selectedVoiceName ??
                        settings.selectedVoiceId}
                </bdi>
            </div>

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
                    : 'مراجعة التسجيل'}
            </Button>

            <p className="text-muted-foreground text-center text-sm leading-7">
                لن يبدأ التوليد قبل تأكيدك في الخطوة التالية.
            </p>
        </section>
    );
}
