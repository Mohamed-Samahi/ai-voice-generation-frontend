'use client';
import { FieldError, fieldProps } from '@/components/shared/field-error';
import { useState } from 'react';
import { AudioLines, Info, LoaderCircle, Settings2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { StudioController } from '@/hooks/studio/use-studio';
import type { DraftSections, GenerationInput, PreparedScript } from './studio.schema';

export function draftFromScript(script: PreparedScript): DraftSections {
    const sections = { title: '', hadeeth: '', text: '' };
    for (const sentence of script.sentences)
        sections[sentence.section ?? 'hadeeth'] += sentence.taggedText ?? sentence.originalText;
    return {
        title: sections.title.trim(),
        hadeeth: sections.hadeeth.trim(),
        text: sections.text.trim(),
    };
}
const labels = { title: 'العنوان', hadeeth: 'السند والحديث', text: 'النص والشرح' };
export function ScriptReview({
    studio,
    script,
    voice,
    onBack,
    onSettings,
}: {
    studio: StudioController;
    script: PreparedScript;
    voice: GenerationInput['voice'];
    onBack: () => void;
    onSettings: () => void;
}) {
    const [initial] = useState(() => draftFromScript(script));
    const [draft, setDraft] = useState(initial);
    const [prompt, setPrompt] = useState('');
    const pending = studio.isPending || studio.stale;
    const promptError = prompt && !prompt.trim()
        ? 'اكتب طلب التعديل أو اترك الحقل فارغًا.'
        : studio.fieldErrors?.prompt;
    // Check only the explanation. Never use title or Hadeeth marks as evidence
    // that the separate commentary was vocalized.
    const commentary = draft.text.replace(/\[[^\]]+\]/gu, '').replace(/«[^»]*»|“[^”]*”/gu, '');
    const words =
        commentary.match(/[\p{Script=Arabic}\p{M}]+/gu)?.filter((word) => /\p{L}/u.test(word)) ??
        [];
    const bareWords = words.filter((word) => !/[\u064B-\u0652\u0670]/u.test(word));
    const unvocalized = words.length > 0 && bareWords.length === words.length;
    function message(field: keyof DraftSections) {
        if (field === 'hadeeth' && !draft.hadeeth.trim()) return 'أدخل نص الحديث.';
        const plain = draft[field].replace(/\[[^\]]+\]/gu, '');
        if (draft[field].trim() && !/(?=\p{L})\p{Script=Arabic}/u.test(plain)) {
            return 'أدخل نصًا عربيًا في هذا الحقل.';
        }
        if (field === 'text' && unvocalized) {
            return 'الشرح بلا تشكيل. شكّله يدويًا أو اطلب من Gemini تشكيله قبل توليد الصوت.';
        }
        return studio.fieldErrors?.[`review.${field}`];
    }
    return (
        <section className="studio-panel">
            <div className="section-row">
                <h2 className="heading-card">مراجعة النص</h2>
                <Button variant="outline" disabled={pending} onClick={onSettings}>
                    <Settings2 />
                    إعدادات الصوت
                </Button>
            </div>
            <p className="app-note">
                <Info aria-hidden />
                {script.preparationNotice ??
                    'راجع التشكيل وتوجيهات الإلقاء بين الأقواس. أبقِ توجيهًا قبل أول كلمة. يبدأ استهلاك رصيد الصوت عند توليد التسجيل.'}
            </p>
            {(Object.keys(labels) as (keyof DraftSections)[]).map(
                (field) =>
                    initial[field] && (
                        <div key={field} className="space-y-2">
                            <label htmlFor={'review-' + field}>{labels[field]}</label>
                            <textarea
                                id={'review-' + field}
                                lang="ar"
                                dir="rtl"
                                disabled={pending}
                                spellCheck={false}
                                className="studio-editor review-text"
                                value={draft[field]}
                                {...fieldProps('review-' + field, message(field))}
                                onChange={(e) => {
                                    studio.clearFieldError?.(`review.${field}`);
                                    setDraft({ ...draft, [field]: e.target.value });
                                }}
                            />
                            <FieldError id={'review-' + field} message={message(field)} />
                        </div>
                    ),
            )}
            <details>
                <summary>توجيهات الإلقاء المتاحة</summary>
                <div dir="ltr" className="flex flex-wrap gap-2 p-2 text-sm">
                    {script.catalog?.map((t) => (
                        <bdi key={t.id}>[{t.label}]</bdi>
                    ))}
                </div>
            </details>
            <div className="space-y-3 rounded-xl bg-stone-50 p-4">
                <label className="font-semibold" htmlFor="ai-prompt">
                    اطلب تعديلًا من الذكاء الاصطناعي
                </label>
                <textarea
                    id="ai-prompt"
                    className="studio-editor review-text"
                    placeholder="مثلاً، اجعل الإلقاء أكثر حزمًا أو أضف وقفة قصيرة قبل الخاتمة"
                    disabled={pending}
                    maxLength={1200}
                    value={prompt}
                    {...fieldProps('ai-prompt', promptError)}
                    onChange={(e) => {
                        studio.clearFieldError?.('prompt');
                        setPrompt(e.target.value);
                    }}
                />
                <FieldError id="ai-prompt" message={promptError} />
                <div className="studio-actions">
                    <Button
                        variant="outline"
                        disabled={pending || !prompt.trim() || !draft.hadeeth.trim()}
                        onClick={() => studio.refine(draft, prompt)}
                    >
                        {studio.operation === 'refine' ? (
                            <LoaderCircle className="animate-spin" />
                        ) : (
                            <Sparkles />
                        )}
                        تعديل النص بالذكاء الاصطناعي
                    </Button>
                </div>
            </div>
            {studio.stale && (
                <Button
                    variant="outline"
                    disabled={studio.isPending}
                    onClick={studio.restoreScript}
                >
                    استعادة أحدث نسخة من الخادم
                </Button>
            )}
            {studio.error && (
                <p role="alert" className="settings-error">
                    {studio.error}
                </p>
            )}
            {bareWords.length > 0 && (
                <div className="space-y-3">
                    {!unvocalized && (
                        <p role="status" className="app-note">
                            <Info aria-hidden />
                            بعض كلمات الشرح بلا تشكيل. راجعها للتأكّد من النطق.
                        </p>
                    )}
                    <div className="studio-actions">
                        <Button
                            variant="outline"
                            disabled={pending}
                            onClick={() =>
                                studio.refine(
                                    draft,
                                    'شكّل الشرح كاملًا مع الحفاظ على النص والتوجيهات.',
                                    true,
                                )
                            }
                        >
                            {studio.operation === 'refine' ? (
                                <LoaderCircle className="animate-spin" />
                            ) : (
                                <Sparkles />
                            )}
                            تشكيل الشرح باستخدام Gemini
                        </Button>
                    </div>
                </div>
            )}
            <div className="studio-actions">
                <Button variant="outline" disabled={pending} onClick={onBack}>
                    السابق
                </Button>
                <Button
                    disabled={pending || !draft.hadeeth.trim() || unvocalized}
                    onClick={() => studio.reviewAndGenerate(draft, voice)}
                >
                    <AudioLines />
                    توليد التسجيل الصوتي
                </Button>
            </div>
        </section>
    );
}
