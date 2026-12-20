import { infiniteQueryOptions } from '@tanstack/react-query';

import {
    apiJson,
    apiRequest,
} from '@/lib/api/api-client';

import {
    recordingSchema,
    recordingsFilterSchema,
    recordingsPageSchema,
    type RecordingsPage,
} from './recordings.schema';

const RECORDINGS = '/recordings';

export const recordingKeys = {
    all: ['recordings'] as const,

    owner: (userId: string) =>
        ['recordings', userId] as const,

    list: (userId: string, search: string) =>
        ['recordings', userId, 'list', search] as const,
};

interface GetRecordingsOptions {
    userId: string;
    search: string;
    cursor: string | null;
    origin?: string;
    cookie?: string;
    signal: AbortSignal;
}

export async function getRecordings({
    userId,
    search,
    cursor,
    origin,
    cookie,
    signal,
}: GetRecordingsOptions): Promise<RecordingsPage> {
    const input = recordingsFilterSchema.parse({
        search,
        cursor,
        limit: 20,
    });

    const params = new URLSearchParams({
        limit: String(input.limit),
    });

    if (input.search) {
        params.set('search', input.search);
    }

    if (input.cursor) {
        params.set('cursor', input.cursor);
    }

    const data = await apiJson(
        `${RECORDINGS}?${params.toString()}`,
        {
            origin,
            cookie,

            headers: {
                'X-Expected-User': encodeURIComponent(userId),
            },

            signal: AbortSignal.any([
                signal,
                AbortSignal.timeout(15_000),
            ]),
        },
    );

    return recordingsPageSchema.parse(data);
}

export function recordingsOptions(
    userId: string,
    search: string,
    request?: {
        origin: string;
        cookie?: string;
    },
) {
    return infiniteQueryOptions({
        queryKey: recordingKeys.list(userId, search),

        initialPageParam: null as string | null,

        queryFn: ({ pageParam, signal }) =>
            getRecordings({
                userId,
                search,
                cursor: pageParam,
                signal,
                ...request,
            }),

        getNextPageParam: (page) =>
            page.nextCursor ?? undefined,

        staleTime: 60_000,

        retry: false,

        refetchOnWindowFocus: false,

        refetchOnReconnect: false,
    });
}

export async function getRecordingAudio(
    userId: string,
    recordingId: string,
    action: 'audio' | 'download',
    signal: AbortSignal,
): Promise<Blob> {
    const id = recordingSchema.shape.id.parse(
        recordingId,
    );

    const response = await apiRequest(
        `${RECORDINGS}/${id}/${action}`,
        {
            headers: {
                'X-Expected-User': encodeURIComponent(userId),
            },

            signal: AbortSignal.any([
                signal,
                AbortSignal.timeout(105_000),
            ]),
        },
    );

    const contentType =
        response.headers.get('Content-Type') ?? '';

    if (
        response.status !== 200 ||
        !contentType.toLowerCase().startsWith('audio/mpeg') ||
        response.headers.has('Content-Range')
    ) {
        throw new Error('Invalid recording response');
    }

    const blob = await response.blob();

    const contentLength =
        response.headers.get('Content-Length');

    if (
        blob.size === 0 ||
        (
            contentLength !== null &&
            !response.headers.has('Content-Encoding') &&
            Number(contentLength) !== blob.size
        )
    ) {
        throw new Error('Incomplete recording response');
    }

    return blob;
}

export async function removeRecording(
    userId: string,
    recordingId: string,
): Promise<void> {
    const id = recordingSchema.shape.id.parse(
        recordingId,
    );

    const response = await apiRequest(
        `${RECORDINGS}/${id}`,
        {
            method: 'DELETE',

            headers: {
                'X-Expected-User': encodeURIComponent(userId),
            },

            signal: AbortSignal.timeout(15_000),
        },
    );

    if (response.status !== 204) {
        throw new Error('Unexpected deletion response');
    }
}