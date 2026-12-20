'use client';

import { useRef, useState } from 'react';

import {
    CheckCircle2,
    ExternalLink,
    Eye,
    EyeOff,
    KeyRound,
    LoaderCircle,
    Unplug,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { ConfirmAction } from '@/components/shared/confirm-action';

import { getErrorMessage } from '@/lib/api/api-error';

import type { SettingsEditor } from '@/hooks/settings/use-settings-editor';

import type { Provider, Settings } from './settings.schema';

const providers = {
    geminiApiKey: {
        name: 'Gemini',
        url: 'https://aistudio.google.com/apikey',
        description:
            'يُستخدم لتحضير النص وإضافة توجيهات الإلقاء وتصحيح النطق.',
        help:
            'أنشئ مفتاحًا يسمح بالوصول إلى نموذج Gemini، ثم انسخه هنا.',
    },

    elevenLabsApiKey: {
        name: 'ElevenLabs',
        url: 'https://elevenlabs.io/app/developers/api-keys',
        description:
            'يُستخدم لتوليد التسجيلات الصوتية باستخدام أصوات حسابك.',
        help:
            'فعّل صلاحيات قراءة الأصوات وتوليد الكلام. تحتاج القواميس إلى صلاحيات القراءة والكتابة، وإعادة التشغيل إلى قراءة السجل. يتحقق الربط من قراءة الأصوات فقط.',
    },
} as const;

interface ProviderFormProps {
    provider: Provider;
    editor: SettingsEditor;
    onSaved?: (settings: Settings) => void;
    onboarding?: boolean;
}

export function ProviderForm({
    provider,
    editor,
    onSaved,
    onboarding = false,
}: ProviderFormProps) {
    const inputRef = useRef<HTMLInputElement>(null);

    const [revealed, setRevealed] = useState(false);
    const [editing, setEditing] = useState(false);

    const config = providers[provider];

    const savedKey = editor.settings[provider];

    const connected = Boolean(savedKey);

    const verification =
        provider === 'geminiApiKey'
            ? editor.settings.verification.geminiModelReadAt
            : editor.settings.verification
                .elevenLabsVoicesReadAt;

    const error = editor.errorFor(provider);

    const busy =
        editor.isPending && editor.activeArea === provider;

    const elevenLabs = provider === 'elevenLabsApiKey';

    async function submit() {
        const input = inputRef.current;

        if (!input || !input.reportValidity()) {
            return;
        }

        const key = input.value.trim();

        if (!key) {
            input.focus();
            return;
        }

        input.value = '';

        setRevealed(false);

        const saved = await editor.save(provider, {
            [provider]: key,
        });

        if (saved) {
            setEditing(false);
            onSaved?.(saved);
        }
    }

    async function disconnect() {
        const saved = await editor.save(provider, {
            [provider]: null,
        });

        if (saved) {
            setEditing(false);
            setRevealed(false);
        }
    }

    return (
        <section className="settings-panel">
            <div className="flex items-center gap-3">
                <span className="settings-icon">
                    <KeyRound aria-hidden="true" />
                </span>

                <h2 className="heading-card">
                    ربط حساب {config.name}
                </h2>
            </div>

            <p className="body-text">
                {config.description}
            </p>

            {connected && (
                <div className="bg-primary-50 text-primary-950 space-y-2 rounded-2xl p-4">
                    <div className="flex items-center gap-2">
                        <CheckCircle2
                            aria-hidden="true"
                            className="size-5"
                        />

                        <span>تم الربط بنجاح</span>
                    </div>

                    <bdi dir="ltr" className="font-mono">
                        {savedKey}
                    </bdi>

                    {verification && (
                        <p className="text-sm">
                            آخر تحقق{' '}
                            <time dateTime={verification}>
                                {new Intl.DateTimeFormat(
                                    'ar-EG',
                                    {
                                        dateStyle: 'medium',
                                        timeZone: 'Asia/Dubai',
                                    },
                                ).format(
                                    new Date(verification),
                                )}
                            </time>
                        </p>
                    )}
                </div>
            )}

            {(!connected || editing) && (
                <form
                    className="flex flex-col gap-4"
                    autoComplete="off"
                    onSubmit={(event) => {
                        event.preventDefault();

                        void submit();
                    }}
                >
                    <details className="text-sm leading-7">
                        <summary className="text-primary-700 min-h-11 cursor-pointer py-2 font-semibold">
                            كيف أحصل على المفتاح؟
                        </summary>

                        <p>{config.help}</p>

                        <a
                            href={config.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`فتح إعدادات ${config.name}`}
                            className="text-primary-700 inline-flex min-h-11 items-center gap-2 font-semibold underline"
                        >
                            فتح {config.name}

                            <ExternalLink
                                aria-hidden="true"
                                className="size-4"
                            />
                        </a>
                    </details>

                    {connected && elevenLabs && (
                        <p className="bg-secondary-100 text-secondary-950 rounded-xl p-4 text-sm leading-7">
                            سيؤدي حفظ مفتاح ElevenLabs إلى
                            إلغاء اختيار الصوت والقاموس الحاليين.
                            ستحتاج إلى اختيارهما مجددًا.
                        </p>
                    )}

                    <label
                        htmlFor={provider}
                        className="font-medium"
                    >
                        مفتاح {config.name}
                    </label>

                    <div className="flex min-w-0 gap-2">
                        <Input
                            ref={inputRef}
                            id={provider}
                            dir="ltr"
                            type={revealed ? 'text' : 'password'}
                            required
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            maxLength={1024}
                            disabled={editor.isPending}
                            aria-invalid={Boolean(error)}
                            aria-describedby={
                                error
                                    ? `${provider}-error`
                                    : undefined
                            }
                            className="h-12 min-w-0 flex-1"
                            onChange={() => {
                                if (error) {
                                    editor.resetError();
                                }
                            }}
                        />

                        <Button
                            type="button"
                            variant="outline"
                            className="size-12"
                            aria-label={
                                revealed
                                    ? 'إخفاء المفتاح'
                                    : 'إظهار المفتاح'
                            }
                            title={
                                revealed
                                    ? 'إخفاء المفتاح'
                                    : 'إظهار المفتاح'
                            }
                            aria-pressed={revealed}
                            onClick={() =>
                                setRevealed(!revealed)
                            }
                        >
                            {revealed ? (
                                <EyeOff aria-hidden="true" />
                            ) : (
                                <Eye aria-hidden="true" />
                            )}
                        </Button>
                    </div>

                    <Button
                        type="submit"
                        className="min-h-12"
                        disabled={editor.isPending}
                        title="التحقق من المفتاح وحفظه"
                    >
                        {busy && (
                            <LoaderCircle
                                aria-hidden="true"
                                className="animate-spin motion-reduce:animate-none"
                            />
                        )}

                        {busy
                            ? 'جارٍ التحقق...'
                            : 'التحقق والحفظ'}
                    </Button>

                    {editing && (
                        <Button
                            type="button"
                            variant="ghost"
                            className="min-h-11"
                            disabled={editor.isPending}
                            onClick={() => {
                                setEditing(false);
                                setRevealed(false);
                                editor.resetError();
                            }}
                        >
                            إلغاء
                        </Button>
                    )}
                </form>
            )}

            {error && (
                <p
                    id={`${provider}-error`}
                    role="alert"
                    className="settings-error"
                >
                    {getErrorMessage(error)}
                </p>
            )}

            {connected && !editing && (
                <div className="flex flex-wrap gap-3">
                    {onboarding && (
                        <Button
                            className="min-h-11"
                            onClick={() =>
                                onSaved?.(editor.settings)
                            }
                        >
                            متابعة
                        </Button>
                    )}

                    <Button
                        variant="outline"
                        className="min-h-11"
                        disabled={editor.isPending}
                        title="استبدال المفتاح الحالي"
                        onClick={() => {
                            editor.resetError();
                            setEditing(true);
                        }}
                    >
                        تغيير المفتاح
                    </Button>

                    {!onboarding && (
                        <ConfirmAction
                            trigger={
                                <Button
                                    variant="ghost"
                                    className="text-destructive min-h-11"
                                    disabled={editor.isPending}
                                    title="فصل الحساب"
                                >
                                    <Unplug aria-hidden="true" />
                                    فصل الحساب
                                </Button>
                            }
                            title={`فصل حساب ${config.name}`}
                            description={
                                elevenLabs
                                    ? 'سيتم حذف المفتاح المحفوظ وإلغاء اختيار الصوت والقاموس. هل تريد المتابعة؟'
                                    : 'سيتم حذف المفتاح المحفوظ وستحتاج إلى ربط الحساب مجددًا قبل توليد التسجيلات.'
                            }
                            confirmLabel="تأكيد الفصل"
                            onConfirm={() => void disconnect()}
                        />
                    )}
                </div>
            )}
        </section>
    );
}