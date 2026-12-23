import 'server-only';

import { cache } from 'react';

import { cookies } from 'next/headers';

import {
    getCurrentUser,
} from '@/features/auth/auth.api';

export const getServerRequest = cache(async () => {
    if (
        process.env.NODE_ENV === 'development' &&
        process.env.NEXT_PUBLIC_UI_PREVIEW === 'true'
    ) {
        return {
            origin: '',
            cookie: 'ui_preview=local',
        };
    }

    const origin = process.env.API_ORIGIN;

    const cookieName = process.env.AUTH_COOKIE_NAME;

    if (!origin || !cookieName) {
        throw new Error(
            'Missing server API configuration.',
        );
    }

    const cookieStore = await cookies();

    const session = cookieStore.get(cookieName);

    const validSession =
        session &&
        /^[a-f0-9]{64}$/.test(session.value);

    return {
        origin,

        cookie: validSession
            ? `${cookieName}=${session.value}`
            : undefined,
    };
});

export const getServerSession = cache(async () => {
    const request = await getServerRequest();

    if (!request.cookie) {
        return null;
    }

    return getCurrentUser({
        ...request,

        signal: AbortSignal.timeout(10_000),
    });
});