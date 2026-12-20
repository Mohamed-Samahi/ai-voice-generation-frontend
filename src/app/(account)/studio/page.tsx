'use client';

import Link from 'next/link';

import {
    AudioLines,
    ArrowLeft,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useSettings } from '@/hooks/settings/use-settings';

export default function StudioPage() {
    const { data: settings } = useSettings();

    if (!settings) {
        return null;
    }

    const ready =
        settings.onboarding.readyForGeneration;

    return (
        <section className="section-content">
            <header className="section-header">
                <span className="heading-label">
                    الاستوديو الصوتي
                </span>

                <h1 className="heading-section">
                    أنشئ تسجيلك الصوتي
                </h1>
            </header>

            <div className="app-panel shadow-surface flex flex-col items-start gap-5 bg-white">
                <div className="bg-primary-50 text-primary-700 flex size-14 items-center justify-center rounded-2xl">
                    <AudioLines
                        aria-hidden="true"
                        className="size-7"
                    />
                </div>

                {ready ? (
                    <>
                        <h2 className="heading-card">
                            اكتمل إعداد حسابك
                        </h2>

                        <p className="body-text">
                            الصوت المختار
                            {' — '}
                            <bdi>
                                {settings.selectedVoiceName ??
                                    settings.selectedVoiceId}
                            </bdi>
                        </p>
                    </>
                ) : (
                    <>
                        <h2 className="heading-card">
                            أكمل إعداد حسابك
                        </h2>

                        <p className="body-text">
                            {!settings.onboarding.geminiConfigured
                                ? 'اربط حساب Gemini للبدء.'
                                : !settings.onboarding.elevenLabsConfigured
                                    ? 'اربط حساب ElevenLabs للمتابعة.'
                                    : 'اختر الصوت الذي تريد استخدامه.'}
                        </p>

                        <Button
                            asChild
                            className="min-h-11"
                        >
                            <Link
                                href="/setup"
                                title="متابعة إعداد الحساب"
                            >
                                إكمال الإعداد

                                <ArrowLeft aria-hidden="true" />
                            </Link>
                        </Button>
                    </>
                )}
            </div>
        </section>
    );
}