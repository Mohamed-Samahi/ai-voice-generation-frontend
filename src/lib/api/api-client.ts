import { ApiError } from './api-error';

import { settingsFixture } from '../../../tests/fixtures/settings';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface ApiRequestOptions {
    method?: HttpMethod;
    body?: unknown;
    signal?: AbortSignal;

    origin?: string;
    cookie?: string;

    sessionToken?: string;
    headers?: HeadersInit;

    expectedUserId?: string;
}

export async function apiRequest(
    endpoint: string,
    options: ApiRequestOptions = {},
): Promise<Response> {
    if (
        process.env.NODE_ENV === 'development' &&
        process.env.NEXT_PUBLIC_UI_PREVIEW === 'true'
    ) {
        const path = endpoint.split('?')[0];

        if (options.method && options.method !== 'GET') {
            throw new Error('Disabled during UI preview.');
        }

        switch (path) {
            case '/auth/me':
                return Response.json({
                    user: {
                        id: 'local-user',
                        name: 'Mohamed Samahi',
                        email: 'mohamed@example.com',
                        picture: null,
                    },
                    expiresAt: new Date(
                        Date.now() + 86400000,
                    ).toISOString(),
                });

            case '/settings':
                return Response.json({
                    ...settingsFixture,
                    geminiApiKey: '********1234',
                    elevenLabsApiKey: '********5678',
                    selectedVoiceId: 'voice-1',
                    selectedVoiceName: 'Grown Wise Man',
                    onboarding: {
                        geminiConfigured: true,
                        elevenLabsConfigured: true,
                        voiceSelected: true,
                        dictionarySelected: false,
                        readyForGeneration: true,
                    },
                });

            case '/audio/voices':
                return Response.json({
                    total: 1,
                    voices: [
                        {
                            id: 'voice-1',
                            name: 'Grown Wise Man',
                            category: null,
                            previewUrl: null,
                        },
                    ],
                });

            case '/audio/dictionaries':
                return Response.json({
                    total: 0,
                    dictionaries: [],
                });

            case '/recordings':
                return Response.json({
                    items: [],
                    nextCursor: null,
                });

            default:
                throw new Error(`Unmocked endpoint: ${endpoint}`);
        }
    }

    const {
        method = 'GET',
        body,
        signal,
        origin = '',
        cookie,
        sessionToken,
        headers: customHeaders,
    } = options;

    const headers = new Headers(customHeaders);

    if (options.expectedUserId !== undefined) {
        if (!options.expectedUserId.trim()) {
            throw new Error('Missing expected account identifier');
        }

        headers.set(
            'X-Expected-User',
            encodeURIComponent(options.expectedUserId),
        );
    }

    if (body !== undefined) {
        headers.set('Content-Type', 'application/json');
    }

    if (method !== 'GET') {
        headers.set('X-App-Request', '1');
    }

    if (cookie && typeof window === 'undefined') {
        headers.set('Cookie', cookie);
    }

    if (sessionToken) {
        headers.set('X-Session-Token', sessionToken);
    }

    const response = await fetch(
        `${origin}/api/v1${endpoint}`,
        {
            method,

            headers,

            credentials: 'include',

            cache: 'no-store',

            redirect: 'error',

            signal,

            body:
                body === undefined
                    ? undefined
                    : JSON.stringify(body),
        },
    );

    if (!response.ok) {
        const error = await ApiError.fromResponse(response);

        if (
            typeof window !== 'undefined' &&
            endpoint !== '/auth/google' &&
            (
                error.code === 'AUTH_EXPIRED' ||
                error.code === 'AUTH_REQUIRED'
            )
        ) {
            window.dispatchEvent(
                new CustomEvent('auth:expired', {
                    detail: error.message,
                }),
            );
        }

        throw error;
    }

    return response;
}

export async function apiJson(
    endpoint: string,
    options: ApiRequestOptions = {},
): Promise<unknown> {
    const response = await apiRequest(endpoint, options);

    if (response.status === 204) {
        return undefined;
    }

    return response.json();
}