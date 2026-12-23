import type { DraftSections } from './studio.schema';
import { apiJson, apiRequest } from '@/lib/api/api-client';

import {
    approvalSchema,
    createdSessionSchema,
    generatedAudioSchema,
    generationPreviewSchema,
    preparedScriptSchema,
    retakeSchema,
    progressEventSchema,
    retryResultSchema,
    sessionSchema,
    type GenerationInput,
    type NarrationSections,
    type ProgressEvent,
    type WorkflowSession,
} from './studio.schema';

import {
    appliedCorrectionSchema,
    correctionConfirmationSchema,
    correctionPreviewSchema,
    correctionProposalSchema,
    correctionApplicationSchema,
    correctionSelectionSchema,
    type CorrectionConfirmation,
    type CorrectionApplication,
} from '@/features/corrections/correction.schema';

const CURRENT = '/sessions/current';

export const studioKeys = {
    operation: (userId: string) => ['studio', userId, 'operation'] as const,
};

export async function readProgressStream(
    response: Response,
    onProgress: (event: ProgressEvent) => void,
): Promise<void> {
    if (!response.body) {
        throw new Error('Missing progress stream');
    }

    const reader = response.body.getReader();

    const decoder = new TextDecoder();

    let buffer = '';

    try {
        while (true) {
            const { value, done } = await reader.read();

            if (done) {
                break;
            }

            buffer += decoder.decode(value, {
                stream: true,
            });

            buffer = buffer.replace(/\r\n/g, '\n');

            let boundary = buffer.indexOf('\n\n');

            while (boundary !== -1) {
                const frame = buffer.slice(0, boundary);

                buffer = buffer.slice(boundary + 2);

                const lines = frame.split('\n');

                const event = lines
                    .find((line) => line.startsWith('event:'))
                    ?.slice(6)
                    .trim();

                const data = lines
                    .filter((line) => line.startsWith('data:'))
                    .map((line) => line.slice(5).trimStart())
                    .join('\n');

                if (event === 'closed') {
                    return;
                }

                if (event === 'progress' && data) {
                    const parsed = progressEventSchema.parse(JSON.parse(data));

                    onProgress(parsed);
                }

                boundary = buffer.indexOf('\n\n');
            }
        }
    } finally {
        await reader.cancel().catch(() => undefined);

        reader.releaseLock();
    }
}

export class StudioApi {
    #token: string | null = null;

    private readonly userId: string;

    constructor(userId: string) {
        this.userId = userId;
    }

    get hasSession() {
        return this.#token !== null;
    }

    private get token() {
        if (!this.#token) {
            throw new Error('Missing workflow session');
        }

        return this.#token;
    }

    private get sessionOptions() {
        return {
            sessionToken: this.token,

            expectedUserId: this.userId,
        };
    }

    clear() {
        this.#token = null;
    }

    async create(
        { title, hadeeth, text }: NarrationSections,
        signal: AbortSignal,
    ): Promise<WorkflowSession> {
        const data = await apiJson('/sessions', {
            method: 'POST',

            expectedUserId: this.userId,

            body: { title, hadeeth, text },

            signal,
        });

        const result = createdSessionSchema.parse(data);

        signal.throwIfAborted();

        this.#token = result.sessionToken;

        return sessionSchema.parse(result);
    }

    async current(signal: AbortSignal, includeHistory = false) {
        const endpoint = includeHistory ? `${CURRENT}?history=1` : CURRENT;

        const data = await apiJson(endpoint, {
            ...this.sessionOptions,
            signal,
        });

        return sessionSchema.parse(data);
    }

    async discard(signal: AbortSignal) {
        await apiRequest(CURRENT, {
            method: 'DELETE',
            ...this.sessionOptions,
            signal,
        });

        this.clear();
    }

    async preview(input: GenerationInput, signal: AbortSignal) {
        const data = await apiJson(`${CURRENT}/preview`, {
            method: 'POST',

            ...this.sessionOptions,

            body: input,

            signal,
        });

        return generationPreviewSchema.parse(data);
    }

    async dismiss(confirmationId: string, signal: AbortSignal) {
        await apiRequest(`${CURRENT}/preview`, {
            method: 'DELETE',

            ...this.sessionOptions,

            body: { confirmationId },

            signal,
        });
    }

    async prepare(confirmationId: string, signal: AbortSignal) {
        const data = await apiJson(`${CURRENT}/script`, {
            method: 'POST',

            ...this.sessionOptions,

            body: { confirmationId },

            signal,
        });

        return preparedScriptSchema.parse(data);
    }

    async saveScript(
        scriptRevision: number,
        sections: DraftSections,
        change: { prompt: string; commentaryOnly?: boolean } | { voice: GenerationInput['voice'] },
        signal: AbortSignal,
    ) {
        const action = 'prompt' in change ? 'refine' : 'review';
        const data = await apiJson(`${CURRENT}/script/${action}`, {
            method: 'POST',
            ...this.sessionOptions,
            body: { scriptRevision, sections, ...change },
            signal,
        });
        return preparedScriptSchema.parse(data);
    }

    async retake(
        sentenceId: string,
        taggedText: string,
        audioRevision: number,
        signal: AbortSignal,
    ) {
        const data = await apiJson(`${CURRENT}/audio/retake`, {
            method: 'POST',
            ...this.sessionOptions,
            body: { sentenceId, taggedText, audioRevision },
            signal,
        });
        return retakeSchema.parse(data);
    }

    async generate(signal: AbortSignal) {
        const data = await apiJson(`${CURRENT}/audio`, {
            method: 'POST',

            ...this.sessionOptions,

            body: {},

            signal,
        });

        return generatedAudioSchema.parse(data);
    }

    async retry(failureId: string, usageChecked: boolean, signal: AbortSignal) {
        const data = await apiJson(`${CURRENT}/retry`, {
            method: 'POST',

            ...this.sessionOptions,

            body: {
                failureId,
                usageChecked,
            },

            signal,
        });

        return retryResultSchema.parse(data);
    }

    async subscribe(signal: AbortSignal, onProgress: (event: ProgressEvent) => void) {
        const response = await apiRequest(`${CURRENT}/events`, {
            ...this.sessionOptions,

            headers: {
                Accept: 'text/event-stream',
            },

            signal,
        });

        await readProgressStream(response, onProgress);
    }

    async audio(signal: AbortSignal, sentenceId?: string, range?: string) {
        const path = sentenceId
            ? `${CURRENT}/audio/${encodeURIComponent(sentenceId)}`
            : `${CURRENT}/audio`;

        return apiRequest(path, {
            ...this.sessionOptions,

            signal,

            headers: range ? { Range: range } : undefined,
        });
    }

    async previewCorrection(wordIds: string[], signal: AbortSignal) {
        const selection = correctionSelectionSchema.parse([...new Set(wordIds)]);

        const data = await apiJson(`${CURRENT}/corrections/preview`, {
            method: 'POST',

            ...this.sessionOptions,

            body: {
                wordIds: selection,
            },

            signal,
        });

        return correctionPreviewSchema.parse(data);
    }

    async dismissCorrection(confirmationId: string, signal: AbortSignal) {
        await apiRequest(`${CURRENT}/corrections/preview`, {
            method: 'DELETE',

            ...this.sessionOptions,

            body: {
                confirmationId,
            },

            signal,
        });
    }

    async confirmCorrection(input: CorrectionConfirmation, signal: AbortSignal) {
        const body = correctionConfirmationSchema.parse(input);

        const data = await apiJson(`${CURRENT}/corrections/confirm`, {
            method: 'POST',

            ...this.sessionOptions,

            body,

            signal,
        });

        return correctionProposalSchema.parse(data);
    }

    async applyCorrection(input: CorrectionApplication, signal: AbortSignal) {
        const body = correctionApplicationSchema.parse(input);

        const data = await apiJson(`${CURRENT}/corrections/apply`, {
            method: 'POST',

            ...this.sessionOptions,

            body,

            signal,
        });

        return appliedCorrectionSchema.parse(data);
    }

    async approve(audioRevision: number, title: string | undefined, signal: AbortSignal) {
        const data = await apiJson(`${CURRENT}/approve`, {
            method: 'POST',

            ...this.sessionOptions,

            body: {
                audioRevision,

                ...(title?.trim() ? { title: title.trim() } : {}),
            },

            signal,
        });

        return approvalSchema.parse(data);
    }

    async download(signal: AbortSignal) {
        const response = await apiRequest(`${CURRENT}/download`, {
            ...this.sessionOptions,
            signal,
        });

        const blob = await response.blob();

        if (blob.size === 0 || !blob.type.startsWith('audio/mpeg')) {
            throw new Error('Invalid MP3 response');
        }

        return blob;
    }
}
