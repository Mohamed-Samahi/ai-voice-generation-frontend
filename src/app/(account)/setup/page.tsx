'use client';

import Link from 'next/link';

import { Progress } from '@/components/ui/progress';

import { Button } from '@/components/ui/button';

import { SessionStatus } from '@/features/auth/session-status';

import { useSettings } from '@/hooks/settings/use-settings';

const steps = [
    {
        title: 'ربط حساب Gemini',

        description:
            'يُستخدم لتحضير النص وإضافة توجيهات الإلقاء وتصحيح النطق.',
    },
    {
        title: 'ربط حساب ElevenLabs',

        description:
            'يُستخدم لتوليد التسجيلات الصوتية وإدارة قواميس النطق.',
    },
    {
        title: 'اختيار الصوت',

        description:
            'اختر صوتك المفضل وحدد قاموس النطق عند الحاجة.',
    },
];

export default function SetupPage() {
    const { data: settings } = useSettings();

    if (!settings) {
        return null;
    }

    const {
        geminiConfigured,
        elevenLabsConfigured,
        readyForGeneration,
    } = settings.onboarding;

    const currentStep = !geminiConfigured
        ? 0
        : !elevenLabsConfigured
            ? 1
            : 2;

    const step = steps[currentStep];

    const stepNumber = new Intl.NumberFormat(
        'ar-EG',
    ).format(currentStep + 1);

    return (
        <main className="section-mint flex min-h-dvh items-center">
            <div className="app-container section-spacing">
                <section className="mx-auto flex max-w-xl flex-col gap-6">
                    <header className="section-header">
                        <SessionStatus />

                        <h1 className="heading-section">
                            إعداد حسابك
                        </h1>

                        <p className="body-text">
                            {readyForGeneration
                                ? 'اكتمل إعداد حسابك بنجاح.'
                                : `الخطوة ${stepNumber} من ٣`}
                        </p>
                    </header>

                    <Progress
                        value={
                            readyForGeneration
                                ? 100
                                : (currentStep / 3) * 100
                        }
                        aria-label="تقدّم إعداد الحساب"
                    />

                    <div className="app-panel shadow-surface flex flex-col gap-5 bg-white">
                        {readyForGeneration ? (
                            <Button asChild className="min-h-11">
                                <Link href="/studio">
                                    الانتقال إلى الاستوديو
                                </Link>
                            </Button>
                        ) : (
                            <>
                                <h2 className="heading-card">
                                    {step.title}
                                </h2>

                                <p className="body-text">
                                    {step.description}
                                </p>
                            </>
                        )}
                    </div>

                    <Button
                        asChild
                        variant="ghost"
                        className="min-h-11 self-center"
                    >
                        <Link
                            href="/settings"
                            title="حفظ التقدم والمتابعة لاحقًا"
                        >
                            إكمال الإعداد لاحقًا
                        </Link>
                    </Button>
                </section>
            </div>
        </main>
    );
}