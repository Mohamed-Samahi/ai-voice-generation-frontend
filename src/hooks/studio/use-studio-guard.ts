'use client';

import {
    useEffect,
    useRef,
    useState,
} from 'react';

import { useRouter } from 'next/navigation';

interface StudioGuardOptions {
    dirty: boolean;
    busy: boolean;
}

export function useStudioGuard({
    dirty,
    busy,
}: StudioGuardOptions) {
    const router = useRouter();

    const [destination, setDestination] =
        useState<string | null>(null);

    const bypassRef = useRef(false);

    useEffect(() => {
        if (!dirty) {
            return;
        }

        function beforeUnload(event: BeforeUnloadEvent) {
            if (bypassRef.current) {
                return;
            }

            event.preventDefault();

            event.returnValue = true;
        }

        function handleClick(event: MouseEvent) {
            if (
                bypassRef.current ||
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            const target = event.target;

            if (!(target instanceof Element)) {
                return;
            }

            const anchor = target.closest('a');

            if (
                !anchor ||
                anchor.target === '_blank' ||
                anchor.hasAttribute('download')
            ) {
                return;
            }

            const url = new URL(
                anchor.href,
                window.location.href,
            );

            if (
                url.origin !== window.location.origin ||
                url.pathname === window.location.pathname
            ) {
                return;
            }

            event.preventDefault();

            event.stopPropagation();

            setDestination(
                `${url.pathname}${url.search}`,
            );
        }

        function release() {
            bypassRef.current = true;
        }

        window.addEventListener(
            'beforeunload',
            beforeUnload,
        );

        window.addEventListener('voice:clear', release);

        window.addEventListener('auth:expired', release);

        document.addEventListener(
            'click',
            handleClick,
            true,
        );

        return () => {
            window.removeEventListener(
                'beforeunload',
                beforeUnload,
            );

            window.removeEventListener(
                'voice:clear',
                release,
            );

            window.removeEventListener(
                'auth:expired',
                release,
            );

            document.removeEventListener(
                'click',
                handleClick,
                true,
            );
        };
    }, [dirty]);

    function stay() {
        setDestination(null);
    }

    function leave() {
        if (!destination || busy) {
            return;
        }

        bypassRef.current = true;

        router.push(destination);
    }

    return {
        open: destination !== null,
        stay,
        leave,
    };
}