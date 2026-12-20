import 'server-only';

import { cache } from 'react';

import { cookies } from 'next/headers';

export const getServerRequest = cache(async () => {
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