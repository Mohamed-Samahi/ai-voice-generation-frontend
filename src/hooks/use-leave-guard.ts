'use client';

import {
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    useNavigationGuard,
} from 'nextjs-nav-guard';

import {
    useIsMutating,
} from '@tanstack/react-query';

import {
    settingsKeys,
} from '@/features/settings/settings.api';

interface LeaveGuardOptions {
    dirty?: boolean;
    busy?: boolean;
}

function hasUnsavedSettings() {
    if (typeof document === 'undefined') {
        return false;
    }

    if (
        document.querySelector(
            '[data-unsaved="true"]',
        )
    ) {
        return true;
    }

    const fields = [
        'geminiApiKey',
        'elevenLabsApiKey',
    ];

    return fields.some((id) => {
        const input = document.getElementById(id);

        return (
            input instanceof HTMLInputElement &&
            input.value.length > 0
        );
    });
}

export function useLeaveGuard({
    dirty = false,
    busy = false,
}: LeaveGuardOptions = {}) {
    const released = useRef(false);

    const [localAction, setLocalAction] =
        useState<(() => void) | null>(null);

    const savingSettings = useIsMutating({
        mutationKey: settingsKeys.all,
    });

    const saving = savingSettings > 0;

    const blocked = busy || saving;

    const navigation = useNavigationGuard({
        enabled: ({ type, to }) => {
            if (
                released.current ||
                typeof window === 'undefined'
            ) {
                return false;
            }

            if (
                type === 'replace' &&
                window.location.pathname === '/setup' &&
                new URL(to, window.location.href)
                    .pathname === '/studio'
            ) {
                return Boolean(
                    document.querySelector(
                        '[data-dictionary-unsaved="true"]',
                    ),
                );
            }

            return (
                dirty ||
                blocked ||
                hasUnsavedSettings()
            );
        },
    });

    useEffect(() => {
        function release() {
            released.current = true;
        }

        window.addEventListener(
            'voice:clear',
            release,
        );

        window.addEventListener(
            'auth:expired',
            release,
        );

        return () => {
            window.removeEventListener(
                'voice:clear',
                release,
            );

            window.removeEventListener(
                'auth:expired',
                release,
            );
        };
    }, []);

    function request(action: () => void) {
        if (
            localAction ||
            navigation.active ||
            saving
        ) {
            return;
        }

        if (hasUnsavedSettings()) {
            setLocalAction(() => action);
            return;
        }

        action();
    }

    function stay() {
        if (localAction) {
            setLocalAction(null);
        }

        if (navigation.active) {
            navigation.reject();
        }
    }

    function leave() {
        if (localAction) {
            const action = localAction;

            setLocalAction(null);

            action();

            return;
        }

        navigation.accept();
    }

    return {
        open:
            navigation.active ||
            localAction !== null,

        local: localAction !== null,

        blocked,

        saving,

        request,

        stay,

        leave,
    };
}

export type LeaveGuard = ReturnType<
    typeof useLeaveGuard
>;