'use client';

import { useMutation } from '@tanstack/react-query';

import {
    RefreshCw,
    WifiOff,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { checkApiHealth } from '@/features/auth/auth.api';

import { getErrorMessage } from '@/lib/api/api-error';

interface ConnectionErrorProps {
    message: string;
}

export function ConnectionError({
    message,
}: ConnectionErrorProps) {
    const healthCheck = useMutation({
        mutationFn: checkApiHealth,

        retry: false,

        networkMode: 'always',

        onSuccess: () => {
            window.location.reload();
        },
    });

    return (
        <main className="section-sand flex min-h-dvh items-center">
            <div className="app-container">
                <section className="app-panel shadow-surface mx-auto flex max-w-md flex-col items-center gap-5 bg-white text-center">
                    <WifiOff
                        aria-hidden="true"
                        className="text-primary-600 size-10"
                    />

                    <h1 className="heading-card">
                        تعذّر تحميل التطبيق
                    </h1>

                    <p
                        role="alert"
                        className="body-text"
                    >
                        {healthCheck.error
                            ? getErrorMessage(healthCheck.error)
                            : message}
                    </p>

                    <Button
                        className="min-h-11"
                        disabled={healthCheck.isPending}
                        onClick={() => healthCheck.mutate()}
                        title="فحص الاتصال وإعادة تحميل التطبيق"
                    >
                        <RefreshCw
                            aria-hidden="true"
                            className={
                                healthCheck.isPending
                                    ? 'animate-spin motion-reduce:animate-none'
                                    : ''
                            }
                        />

                        {healthCheck.isPending
                            ? 'جارٍ فحص الاتصال...'
                            : 'فحص الاتصال'}
                    </Button>
                </section>
            </div>
        </main>
    );
}