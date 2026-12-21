'use client';

import {
    useEffect,
    useState,
} from 'react';

import { BookOpen } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { ConfirmAction } from '@/components/shared/confirm-action';

import {
    useDictionaries,
    useDictionaryEntries,
} from '@/hooks/audio/use-audio-resources';

import type { SettingsEditor } from '@/hooks/settings/use-settings-editor';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

interface DictionaryManagerProps {
    editor: SettingsEditor;
}

export function DictionaryManager({
    editor,
}: DictionaryManagerProps) {
    const { settings, userId } = editor;

    const dictionaries = useDictionaries(
        userId,
        settings,
    );

    const [selected, setSelected] = useState('');

    const [viewing, setViewing] = useState(false);

    const [word, setWord] = useState<string>();

    const [waiting, setWaiting] = useState(false);

    const entries = useDictionaryEntries(
        userId,
        settings,
        word,
        viewing,
    );

    const error = editor.errorFor('dictionary');

    const pending = settings.dictionaryCreationPending;

    const retryAfter =
        error instanceof ApiError
            ? error.retryAfter
            : undefined;

    useEffect(() => {
        const start = window.setTimeout(() => {
            setWaiting(Boolean(retryAfter));
        }, 0);

        const finish = retryAfter
            ? window.setTimeout(() => {
                setWaiting(false);
            }, retryAfter * 1000)
            : undefined;

        return () => {
            window.clearTimeout(start);

            if (finish !== undefined) {
                window.clearTimeout(finish);
            }
        };
    }, [error, retryAfter]);

    async function selectDictionary(id: string | null) {
        const saved = await editor.save('dictionary', {
            dictionaryId: id,
        });

        if (saved) {
            setViewing(false);
            setWord(undefined);
            setSelected('');
        }
    }

    return (
        <section
            className="settings-panel"
            data-unsaved={
                Boolean(
                    selected &&
                    selected !== settings.dictionaryId,
                ) || undefined
            }
            data-dictionary-unsaved={
                Boolean(
                    selected &&
                    selected !== settings.dictionaryId,
                ) || undefined
            }
        >
            <div className="flex items-center gap-3">
                <span className="settings-icon">
                    <BookOpen aria-hidden="true" />
                </span>

                <h2 className="heading-card">
                    قاموس النطق
                </h2>

                <span className="text-muted-foreground text-sm">
                    اختياري
                </span>
            </div>

            <p className="body-text">
                يساعد قاموس النطق على تطبيق التصحيحات
                المحفوظة عند توليد التسجيلات. يمكنك إضافته
                لاحقًا.
            </p>

            {settings.dictionaryId && (
                <div className="bg-primary-50 space-y-4 rounded-2xl p-4">
                    <p className="font-medium break-all">
                        القاموس الحالي —{' '}
                        <bdi>
                            {entries.data?.dictionary?.name ??
                                dictionaries.data?.dictionaries.find(
                                    (item) =>
                                        item.id ===
                                        settings.dictionaryId,
                                )?.name ??
                                settings.dictionaryId}
                        </bdi>
                    </p>

                    <div className="flex flex-wrap gap-3">
                        <Button
                            variant="outline"
                            className="min-h-11"
                            title="عرض قواعد النطق المحفوظة"
                            onClick={() => setViewing(!viewing)}
                        >
                            {viewing
                                ? 'إخفاء القواعد'
                                : 'عرض القواعد'}
                        </Button>

                        <ConfirmAction
                            trigger={
                                <Button
                                    variant="ghost"
                                    className="text-destructive min-h-11"
                                    disabled={editor.isPending}
                                    title="إلغاء اختيار القاموس"
                                >
                                    فصل القاموس
                                </Button>
                            }
                            title="فصل قاموس النطق"
                            description="سيتم إلغاء استخدام القاموس في التطبيق. سيبقى القاموس محفوظًا في حساب ElevenLabs."
                            confirmLabel="تأكيد الفصل"
                            onConfirm={() =>
                                void selectDictionary(null)
                            }
                        />
                    </div>
                </div>
            )}

            {pending && (
                <div className="bg-secondary-100 space-y-4 rounded-2xl p-4">
                    <p className="text-sm leading-7">
                        توجد محاولة سابقة لإنشاء قاموس.
                        تحقق من نتيجتها قبل إنشاء قاموس آخر.
                    </p>

                    <Button
                        className="min-h-11"
                        disabled={
                            editor.isPending || waiting
                        }
                        title="التحقق من محاولة الإنشاء السابقة"
                        onClick={() =>
                            void editor.save(
                                'dictionary',
                                'recover-dictionary',
                            )
                        }
                    >
                        {waiting
                            ? 'انتظر قبل إعادة المحاولة'
                            : 'استرداد القاموس'}
                    </Button>
                </div>
            )}

            <Button
                variant="outline"
                className="min-h-12"
                disabled={
                    dictionaries.isFetching ||
                    editor.isPending
                }
                title="تحميل القواميس المتاحة"
                onClick={() =>
                    void dictionaries.refetch()
                }
            >
                {dictionaries.isFetching
                    ? 'جارٍ تحميل القواميس...'
                    : dictionaries.isError
                        ? 'إعادة المحاولة'
                        : dictionaries.data
                            ? 'تحديث القواميس'
                            : 'عرض القواميس'}
            </Button>

            {dictionaries.isError && (
                <p role="alert" className="settings-error">
                    {getErrorMessage(dictionaries.error)}
                </p>
            )}

            {dictionaries.data &&
                !dictionaries.isError &&
                dictionaries.data.dictionaries.length > 0 && (
                    <>
                        <label
                            htmlFor="selected-dictionary"
                            className="font-medium"
                        >
                            القواميس المتاحة
                        </label>

                        <select
                            id="selected-dictionary"
                            className="settings-select"
                            value={selected}
                            title="اختيار قاموس النطق"
                            onChange={(event) =>
                                setSelected(
                                    event.target.value,
                                )
                            }
                        >
                            <option value="">
                                اختر قاموسًا
                            </option>

                            {dictionaries.data.dictionaries.map(
                                (dictionary) => (
                                    <option
                                        key={dictionary.id}
                                        value={dictionary.id}
                                    >
                                        {dictionary.name}
                                    </option>
                                ),
                            )}
                        </select>

                        <Button
                            className="min-h-11"
                            disabled={
                                !selected ||
                                editor.isPending ||
                                selected === settings.dictionaryId
                            }
                            onClick={() =>
                                void selectDictionary(selected)
                            }
                        >
                            اختيار القاموس
                        </Button>
                    </>
                )}

            {dictionaries.data &&
                !dictionaries.isError &&
                dictionaries.data.dictionaries.length === 0 &&
                !settings.dictionaryId &&
                !pending && (
                    <>
                        <p className="text-sm leading-7">
                            لا توجد قواميس متاحة. يمكنك إنشاء
                            قاموس الآن أو المتابعة بدونه.
                            قد يتطلب المزوّد إضافة أول قاعدة
                            نطق عند الإنشاء.
                        </p>

                        <ConfirmAction
                            trigger={
                                <Button
                                    className="min-h-12"
                                    disabled={editor.isPending}
                                    title="إنشاء قاموس في ElevenLabs"
                                >
                                    إنشاء قاموس جديد
                                </Button>
                            }
                            title="إنشاء قاموس نطق"
                            description="سيتم إنشاء قاموس جديد في حساب ElevenLabs واختياره لهذا التطبيق."
                            confirmLabel="تأكيد الإنشاء"
                            onConfirm={() =>
                                void editor.save(
                                    'dictionary',
                                    'create-dictionary',
                                )
                            }
                        />
                    </>
                )}

            {error && (
                <p role="alert" className="settings-error">
                    {getErrorMessage(error)}
                </p>
            )}

            {viewing && settings.dictionaryId && (
                <div className="space-y-4 border-t pt-5">
                    <h3 className="font-semibold">
                        قواعد النطق
                    </h3>

                    <form
                        className="flex flex-col gap-3"
                        onSubmit={(event) => {
                            event.preventDefault();

                            const data = new FormData(
                                event.currentTarget,
                            );

                            const value = String(
                                data.get('word') ?? '',
                            );

                            const nextWord =
                                value.trim()
                                    ? value
                                    : undefined;

                            if (nextWord === word) {
                                void entries.refetch();
                                return;
                            }

                            setWord(nextWord);
                        }}
                    >
                        <label htmlFor="dictionary-word">
                            البحث بالكلمة والتشكيل
                        </label>

                        <Input
                            id="dictionary-word"
                            name="word"
                            className="h-12"
                            maxLength={256}
                            autoComplete="off"
                            placeholder="مثال — عَلَمٌ"
                        />

                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="submit"
                                className="min-h-11"
                            >
                                بحث
                            </Button>

                            <Button
                                type="reset"
                                variant="outline"
                                className="min-h-11"
                                onClick={() =>
                                    setWord(undefined)
                                }
                            >
                                عرض الكل
                            </Button>
                        </div>
                    </form>

                    {entries.isFetching && (
                        <p role="status">
                            جارٍ تحميل القواعد...
                        </p>
                    )}

                    {entries.isError && (
                        <div className="space-y-3">
                            <p
                                role="alert"
                                className="settings-error"
                            >
                                {getErrorMessage(entries.error)}
                            </p>

                            <Button
                                variant="outline"
                                className="min-h-11"
                                onClick={() => {
                                    if (
                                        entries.error instanceof
                                        ApiError &&
                                        entries.error.code ===
                                        'SETTINGS_CONFLICT'
                                    ) {
                                        void editor.refresh();
                                        return;
                                    }

                                    void entries.refetch();
                                }}
                            >
                                إعادة المحاولة
                            </Button>
                        </div>
                    )}

                    {entries.data && !entries.isError && (
                        <>
                            <p
                                role="status"
                                className="text-muted-foreground text-sm"
                            >
                                عدد القواعد — {entries.data.total}
                            </p>

                            {entries.data.entries.length === 0 && (
                                <p>
                                    لا توجد قواعد مطابقة.
                                </p>
                            )}

                            <ul className="max-h-96 space-y-3 overflow-y-auto">
                                {entries.data.entries.map(
                                    (entry, index) => (
                                        <li
                                            key={`${entry.text}-${index}`}
                                            className="border-border space-y-2 rounded-xl border p-4"
                                        >
                                            <p className="transcript-text">
                                                {entry.text}
                                            </p>

                                            <p className="text-primary-700 wrap-break-word whitespace-pre-wrap">
                                                {entry.type ===
                                                    'alias'
                                                    ? entry.alias
                                                    : entry.phoneme}
                                            </p>

                                            {entry.type ===
                                                'phoneme' && (
                                                    <span className="text-muted-foreground text-xs">
                                                        {entry.alphabet}
                                                    </span>
                                                )}
                                        </li>
                                    ),
                                )}
                            </ul>
                        </>
                    )}
                </div>
            )}
        </section>
    );
} 