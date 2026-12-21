import {
    NextResponse,
    type NextRequest,
} from 'next/server';

import {
    VOICE_PREVIEW_SOURCE,
} from '@/lib/voice-preview';

export function proxy(request: NextRequest) {
    const nonce = Buffer.from(
        crypto.randomUUID(),
    ).toString('base64');

    const development =
        process.env.NODE_ENV === 'development';

    const directives = [
        "default-src 'self'",

        [
            "script-src 'self'",
            `'nonce-${nonce}'`,
            "'strict-dynamic'",
            'https://accounts.google.com/gsi/client',

            ...(development
                ? ["'unsafe-eval'"]
                : []),
        ].join(' '),

        "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",

        "font-src 'self' data:",

        "img-src 'self' data: blob: https://lh3.googleusercontent.com",

        `media-src 'self' blob: ${VOICE_PREVIEW_SOURCE}`,

        [
            "connect-src 'self'",
            'https://accounts.google.com/gsi/',

            ...(development
                ? ['ws:', 'wss:']
                : []),
        ].join(' '),

        'frame-src https://accounts.google.com/gsi/',

        "object-src 'none'",

        "base-uri 'self'",

        "form-action 'self'",

        "frame-ancestors 'none'",

        ...(development
            ? []
            : ['upgrade-insecure-requests']),
    ];

    const policy = directives.join('; ');

    const requestHeaders = new Headers(
        request.headers,
    );

    requestHeaders.set('x-nonce', nonce);

    requestHeaders.set(
        'Content-Security-Policy',
        policy,
    );

    const response = NextResponse.next({
        request: {
            headers: requestHeaders,
        },
    });

    response.headers.set(
        'Content-Security-Policy',
        policy,
    );

    response.headers.set(
        'Cache-Control',
        'private, no-store',
    );

    return response;
}

export const config = {
    matcher: [
        {
            source:
                '/((?!api/|_next/static|_next/image|favicon.ico|assets/|robots.txt|sitemap.xml).*)',
        },
    ],
};