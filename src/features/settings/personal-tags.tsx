'use client';

import { FieldError, fieldMessage, fieldProps } from '@/components/shared/field-error';
import {
    useState,
    type FormEvent,
} from 'react';

import {
    Pencil,
    Plus,
    Tags,
    Trash2,
} from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';

import { ConfirmAction } from '@/components/shared/confirm-action';

import { getErrorMessage } from '@/lib/api/api-error';

import type { SettingsEditor } from '@/hooks/settings/use-settings-editor';

import type { PersonalTag } from './settings.schema';

interface PersonalTagsProps {
    editor: SettingsEditor;
}

const MAX_PERSONAL_TAGS = 20;

export function PersonalTags({
    editor,
}: PersonalTagsProps) {
    const { settings } = editor;

    const [editing, setEditing] =
        useState<PersonalTag | null>(null);

    const [label, setLabel] = useState('');

    const [required, setRequired] = useState(false);

    const error = editor.errorFor('tags');
    const [removing, setRemoving] = useState(false);
    const message = label && !label.trim()
        ? 'أدخل التوجيه أو اترك الحقل فارغًا.'
        : !removing && error
          ? fieldMessage(error, 'tagChange.label') ?? getErrorMessage(error)
          : undefined;

    const reachedLimit =
        settings.personalTags.length >= MAX_PERSONAL_TAGS;

    const changed = editing
        ? label !== editing.label ||
        required !== editing.requiredByDefault
        : Boolean(label || required);

    function reset() {
        setEditing(null);
        setLabel('');
        setRequired(false);

        editor.resetError();
    }

    function edit(tag: PersonalTag) {
        setEditing(tag);
        setLabel(tag.label);
        setRequired(tag.requiredByDefault);

        editor.resetError();

        document.getElementById('personal-tag')?.focus();
    }

    async function submit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (!label.trim()) {
            return;
        }

        setRemoving(false);
        const saved = await editor.save('tags', {
            tagChange: editing
                ? {
                    action: 'update',
                    id: editing.id,
                    label,
                    requiredByDefault: required,
                }
                : {
                    action: 'add',
                    label,
                    requiredByDefault: required,
                },
        });

        if (saved) {
            reset();
        }
    }

    async function remove(tag: PersonalTag) {
        setRemoving(true);
        const saved = await editor.save('tags', {
            tagChange: {
                action: 'remove',
                id: tag.id,
            },
        });

        if (saved && editing?.id === tag.id) {
            reset();
        }
    }

    return (
        <section
            className="settings-panel"
            data-unsaved={changed || undefined}
        >
            <div className="flex items-center gap-3">
                <span className="settings-icon">
                    <Tags aria-hidden="true" />
                </span>

                <h2 className="heading-card">
                    توجيهات الإلقاء
                </h2>
            </div>

            <p className="body-text">
                تساعد التوجيهات على تحديد طبيعة الأداء
                الصوتي، ولا تضمن نتيجة محددة في كل تسجيل.
            </p>

            <details>
                <summary className="text-primary-700 min-h-11 cursor-pointer py-2 font-medium">
                    التوجيهات الأساسية
                </summary>

                <div className="flex flex-wrap gap-2 py-3">
                    {settings.builtInTags.map((tag) => (
                        <bdi
                            key={tag.id}
                            dir="ltr"
                            className="bg-primary-50 text-primary-800 rounded-full px-3 py-2 text-sm"
                        >
                            [{tag.label}]
                        </bdi>
                    ))}
                </div>
            </details>

            <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">
                    توجيهاتي الشخصية
                </h3>

                <span
                    dir="ltr"
                    className="text-muted-foreground text-sm"
                >
                    {settings.personalTags.length} /{' '}
                    {MAX_PERSONAL_TAGS}
                </span>
            </div>

            <form
                onSubmit={submit}
                className="space-y-4"
            >
                <label
                    htmlFor="personal-tag"
                    className="font-medium"
                >
                    {editing
                        ? 'تعديل التوجيه'
                        : 'إضافة توجيه'}
                </label>

                <Input
                    id="personal-tag"
                    dir="ltr"
                    className="h-12"
                    placeholder="[reverent]"
                    required
                    maxLength={64}
                    value={label}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={reachedLimit && !editing}
                    {...fieldProps('personal-tag', message, 'personal-tag-help')}
                    onChange={(event) => {
                        setLabel(event.target.value);

                        if (error) {
                            editor.resetError();
                        }
                    }}
                />

                <FieldError id="personal-tag" message={message} />

                <p
                    id="personal-tag-help"
                    className="text-muted-foreground text-sm leading-7"
                >
                    استخدم كلمة إلى ثلاث كلمات باللغة
                    الإنجليزية، بحد أقصى ٣٢ حرفًا بعد
                    التنسيق. مثال{' '}
                    <bdi dir="ltr">[gentle emphasis]</bdi>
                </p>

                <div className="flex min-h-11 items-center gap-3">
                    <Switch
                        id="required-by-default"
                        checked={required}
                        onCheckedChange={setRequired}
                        disabled={reachedLimit && !editing}
                        title="استخدام التوجيه افتراضيًا"
                    />

                    <label
                        htmlFor="required-by-default"
                        className="flex min-h-11 cursor-pointer items-center"
                    >
                        مطلوب افتراضيًا
                    </label>
                </div>

                {removing && error && (
                    <p
                        role="alert"
                        className="settings-error"
                    >
                        {getErrorMessage(error)}
                    </p>
                )}

                <div className="flex flex-wrap gap-3">
                    {(editing || changed) && (
                        <Button
                            type="button"
                            variant="outline"
                            className="min-h-11"
                            onClick={reset}
                        >
                            إلغاء
                        </Button>
                    )}

                    <Button
                        type="submit"
                        className="min-h-11"
                        disabled={
                            editor.isPending ||
                            !label.trim() ||
                            !changed ||
                            (reachedLimit && !editing)
                        }
                        title={
                            editing
                                ? 'حفظ التوجيه'
                                : 'إضافة توجيه شخصي'
                        }
                    >
                        <Plus aria-hidden="true" />

                        {editing
                            ? 'حفظ التعديل'
                            : 'إضافة التوجيه'}
                    </Button>
                </div>
            </form>

            {settings.personalTags.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                    لم تضف أي توجيهات شخصية بعد.
                </p>
            ) : (
                <ul className="space-y-3">
                    {settings.personalTags.map((tag) => (
                        <li
                            key={tag.id}
                            className="border-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3"
                        >
                            <div className="min-w-0 space-y-1">
                                <bdi
                                    dir="ltr"
                                    className="block font-medium wrap-break-word"
                                >
                                    [{tag.label}]
                                </bdi>

                                {tag.requiredByDefault && (
                                    <span className="text-primary-700 text-sm">
                                        مطلوب افتراضيًا
                                    </span>
                                )}
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    className="size-11"
                                    title={`تعديل ${tag.label}`}
                                    aria-label={`تعديل ${tag.label}`}
                                    disabled={editor.isPending}
                                    onClick={() => edit(tag)}
                                >
                                    <Pencil aria-hidden="true" />
                                </Button>

                                <ConfirmAction
                                    trigger={
                                        <Button
                                            variant="destructive"
                                            className="text-destructive size-11"
                                            title={`حذف ${tag.label}`}
                                            aria-label={`حذف ${tag.label}`}
                                            disabled={
                                                editor.isPending
                                            }
                                        >
                                            <Trash2 aria-hidden="true" />
                                        </Button>
                                    }
                                    title="حذف التوجيه"
                                    description={`هل تريد حذف التوجيه [${tag.label}] من تفضيلاتك؟`}
                                    confirmLabel="تأكيد الحذف"
                                    onConfirm={() =>
                                        void remove(tag)
                                    }
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
