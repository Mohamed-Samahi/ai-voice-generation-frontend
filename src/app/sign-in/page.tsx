import type { Metadata } from 'next';

import {
    AudioLines,
    ShieldCheck,
} from 'lucide-react';

import { GoogleSignIn } from '@/features/auth/google-sign-in';

export const metadata: Metadata = {
    title: 'تسجيل الدخول',
};

export default function SignInPage() {
    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
        throw new Error('GOOGLE_CLIENT_ID is required.');
    }

    return (
        <main className="section-sand flex min-h-dvh items-center">
            <div className="app-container section-spacing">
                <section className="mx-auto flex w-full max-w-md flex-col items-center gap-8">
                    <header className="section-header items-center text-center">
                        <div className="bg-primary-600 mb-3 flex size-16 items-center justify-center rounded-2xl text-white shadow-sm">
                            <AudioLines
                                aria-hidden="true"
                                className="size-8"
                                strokeWidth={1.75}
                            />
                        </div>

                        <span className="heading-label">
                            الاستوديو الصوتي
                        </span>

                        <h1 className="heading-section">
                            أنشئ تسجيلك الصوتي
                        </h1>

                        <p className="text-tertiary-950 max-w-sm text-base leading-8">
                            حوّل نصوصك العربية إلى تسجيلات صوتية،
                            واستمع إليها وصحّح النطق بسهولة.
                        </p>
                    </header>

                    <div className="app-panel shadow-surface flex w-full flex-col items-center gap-6 bg-white">
                        <div className="space-y-2 text-center">
                            <h2 className="heading-card">
                                تسجيل الدخول
                            </h2>

                            <p className="text-tertiary-950 text-sm leading-7">
                                استخدم حساب Google للمتابعة إلى الاستوديو.
                            </p>
                        </div>

                        <GoogleSignIn clientId={clientId} />

                        <div className="border-primary-100 flex items-start gap-3 border-t pt-5">
                            <ShieldCheck
                                aria-hidden="true"
                                className="text-primary-600 mt-1 size-5 shrink-0"
                            />

                            <p className="text-tertiary-950 text-sm leading-7">
                                ستربط حساباتك الشخصية في Gemini
                                وElevenLabs بعد تسجيل الدخول.
                                يُحتسب الاستخدام على حساباتك لدى
                                مزوّدي الخدمة.
                            </p>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}