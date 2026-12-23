'use client';

import { useEffect } from 'react';

import { useRouter } from 'next/navigation';

import { useAuthSession } from '@/hooks/auth/use-auth-session';
import { useSettings } from '@/hooks/settings/use-settings';

import { getErrorMessage } from '@/lib/api/api-error';

export default function AccountEntryPage() {
    const router = useRouter();
    const userId = useAuthSession().data?.user.id;

    const { data: settings, error } = useSettings();

    const ready = settings?.onboarding.readyForGeneration;

    useEffect(() => {
        if (ready === undefined || !settings || !userId) return;
        let completed = false;
        if (settings.onboarding.geminiConfigured && settings.onboarding.elevenLabsConfigured) {
            try {
                completed =
                    localStorage.getItem('voice-setup:' + userId) ===
                    (settings.verification.elevenLabsVoicesReadAt ?? 'done');
            } catch {
                /* Private browsing. */
            }
        }
        router.replace(ready || completed ? '/studio' : '/setup');
    }, [ready, router, settings, userId]);

    if (error) {
        return (
            <main className="app-container section-spacing">
                <p role="alert">{getErrorMessage(error)}</p>
            </main>
        );
    }

    return (
        <main className="section-sand flex min-h-dvh items-center justify-center" role="status">
            جارٍ فتح الاستوديو...
        </main>
    );
}
