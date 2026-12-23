'use client';

import { fieldMessage } from '@/components/shared/field-error';
import { useState } from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import { SessionStatus } from '@/features/auth/session-status';

import { ProviderForm } from '@/features/settings/provider-form';

import { ResourceSelect } from '@/components/shared/voice-controls';
import { useVoices, useDictionaries } from '@/hooks/audio/use-audio-resources';
import { Spinner } from '@/components/ui/spinner';
import { ApiError, getErrorMessage } from '@/lib/api/api-error';
import { useAuthSession } from '@/hooks/auth/use-auth-session';

import { useSettings } from '@/hooks/settings/use-settings';

import { useSettingsEditor } from '@/hooks/settings/use-settings-editor';

import type { Settings } from '@/features/settings/settings.schema';

import { useLeaveGuard } from '@/hooks/use-leave-guard';

import { UnsavedChangesDialog } from '@/components/shared/unsaved-changes-dialog';

function getCurrentStep(settings: Settings) {
    if (!settings.onboarding.geminiConfigured) {
        return 0;
    }

    if (!settings.onboarding.elevenLabsConfigured) {
        return 1;
    }

    return 2;
}

interface SetupWizardProps {
    userId: string;
    settings: Settings;
}

function SetupWizard({ userId, settings }: SetupWizardProps) {
    const router = useRouter();

    const editor = useSettingsEditor(userId, settings);

    const guard = useLeaveGuard();

    const [requestedStep, setRequestedStep] = useState<number | null>(null);

    const currentStep = getCurrentStep(settings);
    const voices = useVoices(userId, settings);
    const dictionaries = useDictionaries(userId, settings);
    const [voice, setVoice] = useState<string>();
    const [dictionary, setDictionary] = useState<string>();
    const voiceId = voice ?? settings.selectedVoiceId ?? '';
    const dictionaryId = dictionary ?? settings.dictionaryId ?? '';
    const error = editor.errorFor('preferences');
    const voiceError = fieldMessage(error, 'selectedVoiceId') ??
        (error instanceof ApiError && error.code.startsWith('VOICE_') ? error.message : undefined);
    const dictionaryError = fieldMessage(error, 'dictionaryId') ??
        (error instanceof ApiError && error.code.startsWith('DICTIONARY_') ? error.message : undefined);
    async function finish() {
        const updates = {
            ...(voiceId !== (settings.selectedVoiceId ?? '') && {
                selectedVoiceId: voiceId || null,
            }),
            ...(dictionaryId !== (settings.dictionaryId ?? '') && {
                dictionaryId: dictionaryId || null,
            }),
        };
        if (Object.keys(updates).length && !(await editor.save('preferences', updates))) return;
        try {
            localStorage.setItem(
                'voice-setup:' + userId,
                settings.verification.elevenLabsVoicesReadAt ?? 'done',
            );
        } catch {
            /* Storage is optional. */
        }
        router.replace('/studio');
    }

    const step = Math.min(requestedStep ?? currentStep, currentStep);

    function advance(saved: Settings) {
        setRequestedStep(Math.min(step + 1, getCurrentStep(saved)));

        window.scrollTo({ top: 0 });
    }

    return (
        <main className="section-sand min-h-dvh">
            <div className="app-container section-spacing-compact">
                <div className="mx-auto flex max-w-xl flex-col gap-5">
                    <header className="section-header">
                        <SessionStatus />

                        <h1 className="heading-section">إعداد حسابك</h1>
                    </header>

                    <Progress
                        steps={['ربط Gemini', 'ربط ElevenLabs', 'اختيار الصوت']}
                        currentStep={step}
                        aria-label="تقدّم إعداد الحساب"
                        className='mt-6'
                    />

                    {editor.refreshRequired && (
                        <div role="alert" className="settings-panel">
                            <p>{editor.refreshError}</p>

                            <Button
                                className="min-h-11"
                                onClick={() => void editor.refresh()}
                                title="إعادة تحميل الإعدادات"
                            >
                                إعادة تحميل الإعدادات
                            </Button>
                        </div>
                    )}

                    <fieldset
                        disabled={editor.isPending || editor.refreshRequired}
                        className="flex min-w-0 flex-col gap-5"
                    >
                        {step === 0 && (
                            <ProviderForm
                                key="gemini"
                                provider="geminiApiKey"
                                editor={editor}
                                onboarding
                                onSaved={advance}
                            />
                        )}

                        {step === 1 && (
                            <ProviderForm
                                key="elevenlabs"
                                provider="elevenLabsApiKey"
                                editor={editor}
                                onboarding
                                onSaved={advance}
                            />
                        )}

                        {step === 2 && (
                            <form
                                className="settings-panel"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    void finish();
                                }}
                            >
                                <h2 className="heading-card">اختيار الصوت</h2>
                                <p className="text-sm text-muted-foreground">
                                    يمكنك تخطّي الاختيارين الآن وتعيينهما لاحقًا من الإعدادات.
                                </p>
                                <label htmlFor="selected-voice">
                                    صوت التسجيل <span className="field-optional">(اختياري)</span>
                                </label>
                                <ResourceSelect
                                    id="selected-voice"
                                    error={voices.isError ? getErrorMessage(voices.error) : voiceError}
                                    value={voiceId || '__later'}
                                    disabled={!voices.data || editor.isPending}
                                    placeholder="اختيار الصوت"
                                    options={[
                                        {
                                            id: '__later',
                                            name: voices.isLoading
                                                ? 'جارٍ تحميل الأصوات…'
                                                : 'الاختيار لاحقًا',
                                        },
                                        ...(voices.data?.voices ?? []),
                                    ]}
                                    onChange={(id) => {
                                        setVoice(id === '__later' ? '' : id);
                                        if (voiceError) editor.resetError();
                                    }}
                                />
                                <label htmlFor="selected-dictionary">
                                    قاموس النطق <span className="field-optional">(اختياري)</span>
                                </label>
                                <ResourceSelect
                                    id="selected-dictionary"
                                    error={dictionaries.isError ? getErrorMessage(dictionaries.error) : dictionaryError}
                                    value={dictionaryId || '__later'}
                                    disabled={!dictionaries.data || editor.isPending}
                                    placeholder="اختيار القاموس"
                                    options={[
                                        {
                                            id: '__later',
                                            name: dictionaries.isLoading
                                                ? 'جارٍ تحميل القواميس…'
                                                : 'دون قاموس',
                                        },
                                        ...(dictionaries.data?.dictionaries ?? []),
                                    ]}
                                    onChange={(id) => {
                                        setDictionary(id === '__later' ? '' : id);
                                        if (dictionaryError) editor.resetError();
                                    }}
                                />
                                {(voices.isError || dictionaries.isError) && (
                                    <div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                if (voices.isError) void voices.refetch();
                                                if (dictionaries.isError)
                                                    void dictionaries.refetch();
                                            }}
                                        >
                                            إعادة المحاولة
                                        </Button>
                                    </div>
                                )}
                                {error && !voiceError && !dictionaryError && (
                                    <p role="alert" className="settings-error">
                                        {getErrorMessage(error)}
                                    </p>
                                )}
                                <Button disabled={editor.isPending} type="submit">
                                    {editor.isPending && <Spinner />}متابعة إلى الاستوديو
                                </Button>
                            </form>
                        )}
                    </fieldset>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        {step > 0 && (
                            <Button
                                variant="outline"
                                className="min-h-11"
                                disabled={editor.isPending}
                                title="العودة إلى الخطوة السابقة"
                                onClick={() => {
                                    guard.request(() => {
                                        editor.resetError();

                                        setRequestedStep(step - 1);

                                        window.scrollTo({
                                            top: 0,
                                        });
                                    });
                                }}
                            >
                                <ArrowRight aria-hidden="true" />
                                السابق
                            </Button>
                        )}

                        {step !== 2 && !editor.isPending && (
                            <Button asChild variant="ghost" className="min-h-11 ms-auto">
                                <Link href="/settings" title="متابعة الإعداد لاحقًا">
                                    إكمال الإعداد لاحقًا
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <UnsavedChangesDialog guard={guard} />
        </main>
    );
}

export default function SetupPage() {
    const { data: session } = useAuthSession();

    const { data: settings } = useSettings();

    if (!settings || !session) {
        return null;
    }

    return <SetupWizard key={session.user.id} userId={session.user.id} settings={settings} />;
}