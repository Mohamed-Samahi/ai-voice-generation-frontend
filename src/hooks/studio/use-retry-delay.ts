'use client';

import {
    useEffect,
    useState,
} from 'react';

export function useRetryDelay(retryAt?: number) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!retryAt) {
            return;
        }

        const interval = window.setInterval(() => {
            const current = Date.now();

            setNow(current);

            if (current >= retryAt) {
                window.clearInterval(interval);
            }
        }, 1000);

        return () => {
            window.clearInterval(interval);
        };
    }, [retryAt]);

    return retryAt
        ? Math.max(0, Math.ceil((retryAt - now) / 1000))
        : 0;
}