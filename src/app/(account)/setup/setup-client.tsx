'use client';

import { useState } from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import { SessionStatus } from '@/features/auth/session-status';

import { ProviderForm } from '@/features/settings/provider-form';

import { VoiceSelector } from '@/features/audio/voice-selector';

import { DictionaryManager } from '@/features/audio/dictionary-manager';

import { useAuthSession } from '@/hooks/auth/use-auth-session';

import { useSettings } from '@/hooks/settings/use-settings';

import { useSettingsEditor } from '@/hooks/settings/use-settings-editor';

import type { Settings } from '@/features/settings/settings.schema';

import {
    useLeaveGuard,
} from '@/hooks/use-leave-guard';

import {
    UnsavedChangesDialog,
} from '@/components/shared/unsaved-changes-dialog';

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

function SetupWizard({
    userId,
    settings,
}: SetupWizardProps) {
    const router = useRouter();

    const editor = useSettingsEditor(userId, settings);

    const guard = useLeaveGuard();

    const [requestedStep, setRequestedStep] =
        useState<number | null>(null);

    const currentStep = getCurrentStep(settings);

    const step = Math.min(
        requestedStep ?? currentStep,
        currentStep,
    );

    const stepLabel = new Intl.NumberFormat(
        'ar-EG',
    ).format(step + 1);

    function advance(saved: Settings) {
        if (saved.onboarding.readyForGeneration) {
            router.replace('/studio');
            return;
        }

        setRequestedStep(
            Math.min(step + 1, getCurrentStep(saved)),
        );

        window.scrollTo({ top: 0 });
    }

    return (
        <main className="section-mint min-h-dvh">
            <div className="app-container section-spacing-compact">
                <div className="mx-auto flex max-w-xl flex-col gap-5">
                    <header className="section-header">
                        <SessionStatus />

                        <h1 className="heading-section">
                            إعداد حسابك
                        </h1>

                        <p
                            role="status"
                            className="body-text"
                        >
                            الخطوة {stepLabel} من ٣
                        </p>
                    </header>

                    <Progress
                        value={
                            settings.onboarding
                                .readyForGeneration
                                ? 100
                                : (step / 3) * 100
                        }
                        aria-label="تقدّم إعداد الحساب"
                    />

                    {editor.refreshRequired && (
                        <div
                            role="alert"
                            className="settings-panel"
                        >
                            <p>{editor.refreshError}</p>

                            <Button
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
                                إعادة تحميل الإعدادات
                            </Button>
                        </div>
                    )}

                    <fieldset
                        disabled={
                            editor.isPending ||
                            editor.refreshRequired
                        }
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
                            <>
                                <DictionaryManager
                                    key={`dictionary-${settings.verification.elevenLabsVoicesReadAt}`}
                                    editor={editor}
                                />

                                <VoiceSelector
                                    key={`voice-${settings.verification.elevenLabsVoicesReadAt}`}
                                    editor={editor}
                                    onboarding
                                    onSaved={advance}
                                />
                            </>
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
                                    editor.resetError();

                                    setRequestedStep(step - 1);

                                    window.scrollTo({
                                        top: 0,
                                    });
                                }}
                            >
                                <ArrowRight aria-hidden="true" />
                                السابق
                            </Button>
                        )}

                        {!editor.isPending && (
                            <Button
                                asChild
                                variant="ghost"
                                className="min-h-11"
                            >
                                <Link
                                    href="/settings"
                                    title="متابعة الإعداد لاحقًا"
                                >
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

    return (
        <SetupWizard
            key={session.user.id}
            userId={session.user.id}
            settings={settings}
        />
    );
}