'use client';

import {
    useRef,
    useState,
} from 'react';

import Script from 'next/script';

import { LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useGoogleLogin } from '@/hooks/auth/use-google-login';

import { getErrorMessage } from '@/lib/api/api-error';

interface GoogleCredentialResponse {
    credential: string;
}

interface GoogleIdentityServices {
    initialize(options: {
        client_id: string;

        callback: (
            response: GoogleCredentialResponse,
        ) => void;

        auto_select: boolean;
    }): void;

    renderButton(
        element: HTMLElement,
        options: {
            type: 'standard';
            theme: 'outline';
            size: 'large';
            shape: 'pill';
            text: 'signin_with';
            locale: string;
            width: number;
        },
    ): void;
}

declare global {
    interface Window {
        google?: {
            accounts: {
                id: GoogleIdentityServices;
            };
        };
    }
}

interface GoogleSignInProps {
    clientId: string;
}

export function GoogleSignIn({
    clientId,
}: GoogleSignInProps) {
    const buttonRef = useRef<HTMLDivElement>(null);

    const initialized = useRef(false);

    const [ready, setReady] = useState(false);

    const [scriptFailed, setScriptFailed] = useState(false);

    const {
        login,
        isPending,
        error,
    } = useGoogleLogin();

    function initializeGoogle() {
        const google = window.google?.accounts.id;

        const button = buttonRef.current;

        if (!google || !button) {
            setScriptFailed(true);

            return;
        }

        if (initialized.current) {
            return;
        }

        initialized.current = true;

        try {
            google.initialize({
                client_id: clientId,

                auto_select: false,

                callback: ({ credential }) => {
                    login(credential);
                },
            });

            google.renderButton(button, {
                type: 'standard',

                theme: 'outline',

                size: 'large',

                shape: 'pill',

                text: 'signin_with',

                locale: 'ar',

                width: Math.min(
                    360,
                    Math.floor(button.clientWidth),
                ),
            });

            setReady(true);
        } catch {
            setScriptFailed(true);
        }
    }

    return (
        <div className="flex w-full flex-col items-center gap-4">
            <Script
                id="google-identity-services"
                src="https://accounts.google.com/gsi/client?hl=ar"
                strategy="afterInteractive"
                onReady={initializeGoogle}
                onError={() => setScriptFailed(true)}
            />

            <div
                ref={buttonRef}
                aria-busy={isPending}
                className={
                    isPending
                        ? 'pointer-events-none flex min-h-11 w-full justify-center opacity-50'
                        : 'flex min-h-11 w-full justify-center'
                }
            />

            {(!ready && !scriptFailed) || isPending ? (
                <div
                    role="status"
                    className="text-primary-700 flex items-center gap-2 text-sm"
                >
                    <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                    />

                    {isPending
                        ? 'جارٍ تسجيل الدخول...'
                        : 'جارٍ تحميل تسجيل الدخول...'}
                </div>
            ) : null}

            {error && (
                <p
                    role="alert"
                    className="text-destructive text-center text-sm leading-7"
                >
                    {getErrorMessage(error)}
                </p>
            )}

            {scriptFailed && (
                <div className="flex flex-col items-center gap-3">
                    <p
                        role="alert"
                        className="text-destructive text-center text-sm leading-7"
                    >
                        تعذّر تحميل خدمة تسجيل الدخول من Google.
                    </p>

                    <Button
                        variant="outline"
                        className="min-h-11"
                        onClick={() => window.location.reload()}
                        title="إعادة تحميل خدمة تسجيل الدخول"
                    >
                        إعادة المحاولة
                    </Button>
                </div>
            )}
        </div>
    );
}