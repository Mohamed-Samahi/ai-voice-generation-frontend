'use client';

import { fieldMessage } from '@/components/shared/field-error';
import { useEffect, useRef, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { settingsKeys } from '@/features/settings/settings.api';

import { audioKeys } from '@/features/audio/audio.api';

import type {
    AppliedCorrection,
    CorrectionProposal,
    CorrectionRound,
    PronunciationEdit,
} from '@/features/corrections/correction.schema';

import { toast } from '@/components/ui/toast';

import { StudioApi, studioKeys } from '@/features/studio/studio.api';

import {
    workflowFailureSchema,
    type Approval,
    type GenerationInput,
    type DraftSections,
    type GenerationPreview,
    type PreparedScript,
    type WorkflowProgress,
    type WorkflowSession,
} from '@/features/studio/studio.schema';

import { ApiError, getErrorMessage } from '@/lib/api/api-error';

import { MAX_CORRECTION_WORDS } from '@/features/corrections/correction.schema';

import { recordingKeys } from '@/features/recordings/recordings.api';

type Operation =
    | 'preview'
    | 'dismiss'
    | 'generate'
    | 'prepare'
    | 'refine'
    | 'retake'
    | 'retry'
    | 'refresh'
    | 'restore'
    | 'approve'
    | 'history'
    | 'download'
    | 'discard'
    | 'correction-preview'
    | 'correction-dismiss'
    | 'correction-confirm'
    | 'correction-apply';

type FieldName = keyof DraftSections | `review.${keyof DraftSections}` | 'prompt' | 'recordingTitle';
type FieldErrors = Partial<Record<FieldName, string>>;

function validationMessages(cause: unknown, operation: Operation) {
    const messages: FieldErrors = {};
    const review = operation === 'refine' || operation === 'generate';
    if (operation === 'preview' || review) {
        for (const key of ['title', 'hadeeth', 'text'] as const) {
            const message = fieldMessage(cause, review ? 'sections.' + key : key);
            const field: FieldName = review ? `review.${key}` : key;
            if (message) messages[field] = message;
        }
    }
    if (operation === 'refine') messages.prompt = fieldMessage(cause, 'prompt');
    if (operation === 'approve') messages.recordingTitle = fieldMessage(cause, 'title');
    return messages;
}

type StudioTask = (signal: AbortSignal) => Promise<void>;

interface PendingTask {
    execute: StudioTask;
    controller: AbortController;
    operation: Operation;
}

function isMissingSession(error: unknown) {
    return (
        error instanceof ApiError &&
        (error.code === 'SESSION_MISSING' || error.code === 'SESSION_CLOSED')
    );
}

export function useStudio(userId: string) {
    const [api] = useState(() => new StudioApi(userId));

    const queryClient = useQueryClient();

    const [correction, setCorrection] = useState<CorrectionRound | null>(null);

    const [retakeTarget, setRetakeTarget] = useState<string | null>(null);
    const [revoicedIds, setRevoicedIds] = useState<string[]>([]);
    const [clipRevisions, setClipRevisions] = useState<Record<string, number>>({});

    const [selectedWordIds, setSelectedWordIds] = useState<string[]>([]);

    const [session, setSession] = useState<WorkflowSession | null>(null);

    const [preview, setPreview] = useState<GenerationPreview | null>(null);

    const [script, setScript] = useState<PreparedScript | null>(null);

    const [approval, setApproval] = useState<Approval | null>(null);

    const [progress, setProgress] = useState<WorkflowProgress | null>(null);

    const [operation, setOperation] = useState<Operation | null>(null);

    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    function clearFieldError(field: FieldName) {
        if (fieldErrors[field]) setFieldErrors((old) => ({ ...old, [field]: undefined }));
    }

    const [stale, setStale] = useState(false);
    const [retryAt, setRetryAt] = useState<number>();

    const [uncertain, setUncertain] = useState(false);

    const [streamLost, setStreamLost] = useState(false);

    const [downloaded, setDownloaded] = useState(false);

    const taskRef = useRef<PendingTask | null>(null);

    const streamRef = useRef<AbortController | null>(null);

    const confirmationRef = useRef<string | null>(null);

    const lockedRef = useRef(false);

    const mountedRef = useRef(false);

    function closeStream() {
        streamRef.current?.abort();

        streamRef.current = null;
    }

    function clearWorkflow() {
        closeStream();

        api.clear();

        confirmationRef.current = null;

        setSession(null);
        setScript(null);
        setStale(false);
        setPreview(null);
        setApproval(null);
        setProgress(null);
        setDownloaded(false);
        setUncertain(false);
        setStreamLost(false);
        setRetryAt(undefined);
        setCorrection(null);

        setSelectedWordIds([]);

        setClipRevisions({});
        setRetakeTarget(null);
        setRevoicedIds([]);
        setFieldErrors({});
    }

    useEffect(() => {
        mountedRef.current = true;

        function release() {
            taskRef.current?.controller.abort();

            streamRef.current?.abort();

            api.clear();
        }

        window.addEventListener('auth:expired', release);

        window.addEventListener('voice:clear', release);

        return () => {
            mountedRef.current = false;

            release();

            window.removeEventListener('auth:expired', release);

            window.removeEventListener('voice:clear', release);
        };
    }, [api]);

    function openStream() {
        closeStream();

        const controller = new AbortController();

        streamRef.current = controller;

        setStreamLost(false);

        async function connect() {
            const delays = [0, 1000, 3000];

            for (const delay of delays) {
                if (controller.signal.aborted) {
                    return;
                }

                if (delay > 0) {
                    await new Promise<void>((resolve) => {
                        window.setTimeout(resolve, delay);
                    });
                }

                if (controller.signal.aborted) {
                    return;
                }

                try {
                    await api.subscribe(controller.signal, (event) => {
                        if (controller.signal.aborted || !mountedRef.current) {
                            return;
                        }

                        setStreamLost(false);

                        if (taskRef.current?.operation === 'retry' && event.failure) return;
                        setProgress(event.progress);

                        setSession((current) => {
                            if (!current || current.sessionId !== event.sessionId) {
                                return current;
                            }

                            return {
                                ...current,

                                status: event.status,

                                progress: event.progress,

                                failure: event.failure,
                            };
                        });
                    });
                } catch (cause) {
                    if (controller.signal.aborted) {
                        return;
                    }

                    if (
                        isMissingSession(cause) ||
                        (cause instanceof ApiError && cause.status === 401)
                    ) {
                        break;
                    }
                }
            }

            if (!controller.signal.aborted && mountedRef.current) {
                setStreamLost(true);
            }
        }

        void connect();
    }

    function invalidateDictionaryResources() {
        void queryClient.invalidateQueries({
            queryKey: settingsKeys.current(userId),
            exact: true,
        });

        void queryClient.invalidateQueries({
            queryKey: [...audioKeys.owner(userId), 'dictionaries'],

            refetchType: 'none',
        });

        void queryClient.invalidateQueries({
            queryKey: [...audioKeys.owner(userId), 'entries'],

            refetchType: 'none',
        });
    }

    function advanceAudioRevision(revision: number, affectedSentenceIds: string[]) {
        setClipRevisions((previous) => {
            const next = { ...previous };

            for (const id of affectedSentenceIds) {
                next[id] = revision;
            }

            return next;
        });

        setCorrection(null);

        setSelectedWordIds([]);

        setApproval(null);

        setDownloaded(false);

        setRetryAt(undefined);

        setUncertain(false);

        setError(null);

        invalidateDictionaryResources();
    }

    function acceptProposal(result: CorrectionProposal) {
        if (
            !correction ||
            result.sessionId !== session?.sessionId ||
            result.confirmationId !== correction.preview.confirmationId ||
            result.audioRevision !== correction.preview.audioRevision
        ) {
            throw new Error('Unexpected correction proposal');
        }

        const expected = new Set(correction.preview.selectedWords.map((word) => word.wordId));

        const returned = new Set(result.corrections.map((item) => item.wordId));

        if (
            expected.size !== returned.size ||
            result.corrections.length !== expected.size ||
            [...returned].some((id) => !expected.has(id))
        ) {
            throw new Error('Incomplete correction proposal');
        }

        setCorrection((current) => {
            if (!current) {
                return current;
            }

            return {
                ...current,
                proposal: result,
            };
        });

        setSession((current) =>
            current
                ? {
                      ...current,
                      status: 'reviewing',
                      currentStep: null,
                      failure: null,
                  }
                : current,
        );

        setError(null);

        setRetryAt(undefined);

        setUncertain(false);
    }

    function acceptAppliedCorrection(result: AppliedCorrection) {
        if (
            !correction ||
            result.sessionId !== session?.sessionId ||
            result.confirmationId !== correction.preview.confirmationId ||
            result.audioRevision !== correction.preview.audioRevision + 1
        ) {
            throw new Error('Unexpected correction revision');
        }

        const expected = new Set(correction.preview.affectedSentenceIds);

        const returned = new Set(result.affectedSentenceIds);

        if (expected.size !== returned.size || [...returned].some((id) => !expected.has(id))) {
            throw new Error('Unexpected sentence replacements');
        }

        advanceAudioRevision(result.audioRevision, result.affectedSentenceIds);

        setSession((current) =>
            current
                ? {
                      ...current,

                      status: result.status,

                      audioRevision: result.audioRevision,

                      hasFinalAudio: true,

                      currentStep: null,

                      failure: null,

                      completedSentences: current.totalSentences,
                  }
                : current,
        );

        setProgress(null);

        toast.success('تم تصحيح النطق', {
            description: result.message,
            id: `correction-${result.audioRevision}`,
        });
    }

    async function synchronize(signal: AbortSignal) {
        const latest = await api.current(AbortSignal.any([signal, AbortSignal.timeout(15_000)]));

        signal.throwIfAborted();

        if (
            session &&
            session.audioRevision > 0 &&
            latest.audioRevision !== session.audioRevision &&
            latest.hasFinalAudio
        ) {
            const knownCorrection =
                correction?.proposal &&
                latest.audioRevision === correction.preview.audioRevision + 1;

            const affectedIds = knownCorrection
                ? correction.preview.affectedSentenceIds
                : (script?.sentences.map((sentence) => sentence.id) ?? []);

            advanceAudioRevision(latest.audioRevision, affectedIds);
        }

        setSession(latest);

        setProgress(latest.progress);

        setUncertain(false);

        if (latest.failure?.retryAt) {
            setRetryAt((previous) => Math.max(previous ?? 0, latest.failure?.retryAt ?? 0));
        }

        if (latest.status === 'idle') {
            confirmationRef.current = null;

            setPreview(null);
        }

        return latest;
    }

    async function handleFailure(cause: unknown, task: PendingTask) {
        const { signal } = task.controller;

        if (signal.aborted || !mountedRef.current) {
            return;
        }

        toast.error('تعذّر إكمال العملية', { description: 'راجع التفاصيل وحاول مجددًا.' });
        if (cause instanceof ApiError && cause.code === 'SCRIPT_STALE') setStale(true);
        const message = getErrorMessage(cause);

        const failure =
            cause instanceof ApiError ? workflowFailureSchema.safeParse(cause.failure) : null;

        const fields = validationMessages(cause, task.operation);
        setFieldErrors(fields);
        const generalError = Object.values(fields).some(Boolean) ? null : message;
        setError(failure?.success ? failure.data.message : generalError);

        if (cause instanceof ApiError && cause.retryAfter) {
            setRetryAt(Date.now() + cause.retryAfter * 1000);
        }

        if (isMissingSession(cause)) {
            clearWorkflow();

            setError(message);

            return;
        }

        if (
            task.operation === 'dismiss' &&
            cause instanceof ApiError &&
            cause.code === 'PREVIEW_STALE'
        ) {
            setPreview(null);
            return;
        }

        if (
            task.operation === 'generate' ||
            task.operation === 'prepare' ||
            task.operation === 'retake' ||
            task.operation === 'retry' ||
            task.operation === 'restore' ||
            task.operation === 'approve' ||
            task.operation === 'refresh' ||
            task.operation === 'correction-preview' ||
            task.operation === 'correction-confirm' ||
            task.operation === 'correction-apply' ||
            task.operation === 'correction-dismiss'
        ) {
            setPreview(null);

            if (api.hasSession) {
                try {
                    const latest = await synchronize(signal);

                    if (correction && latest.audioRevision > correction.preview.audioRevision) {
                        return;
                    }

                    if (latest.failure) {
                        setError(latest.failure.message);
                    }

                    if (
                        cause instanceof ApiError &&
                        cause.code === 'CORRECTION_PREVIEW_STALE' &&
                        !latest.failure &&
                        task.operation === 'correction-dismiss'
                    ) {
                        setCorrection(null);
                    }

                    if (
                        task.operation === 'correction-apply' ||
                        (task.operation === 'retry' && correction?.proposal)
                    ) {
                        invalidateDictionaryResources();
                    }

                    return;
                } catch (refreshError) {
                    if (signal.aborted) {
                        return;
                    }

                    if (isMissingSession(refreshError)) {
                        clearWorkflow();

                        setError(getErrorMessage(refreshError));

                        return;
                    }

                    setUncertain(true);
                }
            }
        }
    }

    const mutation = useMutation({
        mutationKey: studioKeys.operation(userId),

        retry: false,

        gcTime: 0,

        networkMode: 'always',

        mutationFn: async () => {
            const task = taskRef.current;

            if (!task) {
                return;
            }

            try {
                await task.execute(task.controller.signal);
            } catch (cause) {
                await handleFailure(cause, task);
            } finally {
                closeStream();

                if (taskRef.current === task) {
                    taskRef.current = null;

                    lockedRef.current = false;

                    if (mountedRef.current) {
                        setOperation(null);
                    }
                }
            }
        },
    });

    function run(name: Operation, execute: StudioTask) {
        if (lockedRef.current || !mountedRef.current) {
            return;
        }

        lockedRef.current = true;

        setOperation(name);
        setFieldErrors({});
        if (name !== 'retake') setRetakeTarget(null);
        if (name === 'retry') setProgress(null);

        setError(null);

        setStreamLost(false);

        if (name !== 'refresh') {
            setRetryAt(undefined);
        }

        taskRef.current = {
            execute,
            controller: new AbortController(),
            operation: name,
        };

        mutation.mutate();
    }

    function requestPreview(input: GenerationInput) {
        run('preview', async (signal) => {
            const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(20_000)]);

            if (!api.hasSession) {
                const created = await api.create(input, requestSignal);

                setSession(created);
            }

            const result = await api.preview(input, requestSignal);

            signal.throwIfAborted();

            setPreview(result);
        });
    }

    function dismissPreview() {
        if (!preview) {
            return;
        }

        const id = preview.confirmationId;

        run('dismiss', async (signal) => {
            await api.dismiss(id, AbortSignal.any([signal, AbortSignal.timeout(15_000)]));

            signal.throwIfAborted();

            setPreview(null);

            confirmationRef.current = null;
        });
    }

    async function generateAudio(signal: AbortSignal) {
        const result = await api.generate(signal);

        signal.throwIfAborted();

        if (result.status !== 'reviewing' || !result.hasFinalAudio) {
            setUncertain(true);
        }

        const latest = await synchronize(signal);
        if (latest.hasFinalAudio)
            toast.success('التسجيل جاهز للاستماع.', {
                description: 'استمع إليه كاملًا أو راجع كل جملة على حدة.',
            });
    }

    function acceptScript(next: PreparedScript) {
        closeStream();
        setScript(next);
        setSession((current) =>
            current
                ? {
                      ...current,
                      status: 'prepared',
                      failure: null,
                      currentStep: null,
                      totalSentences: next.sentences.length,
                  }
                : current,
        );
        setProgress(null);
        if (next.preparationNotice)
            toast.info('راجع النص قبل التوليد', { description: next.preparationNotice });
        else
            toast.success('النص جاهز للمراجعة', {
                description: 'راجع التشكيل والتوجيهات قبل توليد الصوت.',
            });
    }

    function confirmGeneration() {
        if (!preview || uncertain) {
            return;
        }

        const id = preview.confirmationId;

        run('prepare', async (signal) => {
            confirmationRef.current = id;

            setPreview(null);

            setProgress(null);

            openStream();

            const prepared = await api.prepare(id, signal);

            signal.throwIfAborted();

            acceptScript(prepared);
        });
    }

    function refine(sections: DraftSections, prompt: string, commentaryOnly = false) {
        if (!script?.scriptRevision || !prompt.trim() || uncertain) return;
        const revision = script.scriptRevision;
        run('refine', async (signal) => {
            const next = await api.saveScript(
                revision,
                sections,
                commentaryOnly ? { prompt, commentaryOnly: true } : { prompt },
                signal,
            );
            signal.throwIfAborted();
            setScript(next);
            toast.success(commentaryOnly ? 'تم تحديث الشرح' : 'تم تحديث التوجيهات', {
                description: 'راجع النص المعدّل قبل توليد التسجيل.',
            });
        });
    }

    function reviewAndGenerate(sections: DraftSections, voice: GenerationInput['voice']) {
        if (!script?.scriptRevision || session?.status !== 'prepared' || uncertain) return;
        const revision = script.scriptRevision;
        run('generate', async (signal) => {
            const saved = await api.saveScript(revision, sections, { voice }, signal);
            signal.throwIfAborted();
            setScript(saved);
            setProgress(null);
            openStream();
            await generateAudio(signal);
        });
    }

    function retake(sentenceId: string, taggedText: string) {
        if (session?.status !== 'reviewing' || session.failure || correction || uncertain) return;
        run('retake', async (signal) => {
            setRetakeTarget(sentenceId);
            const saved = await api.retake(sentenceId, taggedText, session.audioRevision, signal);
            signal.throwIfAborted();
            setScript(saved);
            // Retagging preserves the sentence and all original word IDs.
            setClipRevisions((current) => ({ ...current, [sentenceId]: saved.audioRevision }));
            setRevoicedIds((ids) => (ids.includes(sentenceId) ? ids : [...ids, sentenceId]));
            setRetakeTarget(null);
            setSession({ ...session, audioRevision: saved.audioRevision });
            toast.success('تم تحديث الجملة والتسجيل الكامل.', {
                description: 'استمع إلى الجملة للتأكد من الإلقاء الجديد.',
            });
        });
    }

    function retry(usageChecked: boolean) {
        const failure = session?.failure;

        if (
            !failure ||
            failure.recovery === 'stop' ||
            uncertain ||
            Math.max(retryAt ?? 0, failure.retryAt ?? 0) > Date.now()
        ) {
            return;
        }

        if (failure.recovery === 'auto' && !failure.retryable) {
            return;
        }

        if ((failure.recovery === 'review' || failure.recovery === 'fix') && !usageChecked) {
            return;
        }

        run('retry', async (signal) => {
            openStream();

            const result = await api.retry(
                failure.id,
                failure.recovery === 'review' && usageChecked,
                signal,
            );

            signal.throwIfAborted();

            if ('corrections' in result) {
                closeStream();

                acceptProposal(result);

                return;
            }

            if ('regeneratedSentences' in result) {
                closeStream();

                acceptAppliedCorrection(result);

                return;
            }

            if ('sentences' in result) {
                acceptScript(result);
                return;
            }

            await synchronize(signal);
        });
    }

    function refresh() {
        if (!api.hasSession) {
            return;
        }

        run('refresh', async (signal) => {
            await synchronize(signal);
        });
    }

    function restoreScript() {
        const id = confirmationRef.current;

        if (!id || !session || !['prepared', 'reviewing', 'approved'].includes(session.status)) {
            return;
        }

        run('restore', async (signal) => {
            const latest = await synchronize(signal);

            if (!['prepared', 'reviewing', 'approved'].includes(latest.status)) {
                return;
            }

            // The backend returns the existing prepared
            // script for the same confirmed identifier.
            const restored = await api.prepare(id, signal);

            signal.throwIfAborted();

            setScript(restored);
            setStale(false);
            setError(null);

            await synchronize(signal);
        });
    }

    function toggleWord(wordId: string) {
        if (
            lockedRef.current ||
            correction ||
            session?.status !== 'reviewing' ||
            session.failure ||
            uncertain
        ) {
            return;
        }

        setSelectedWordIds((current) => {
            if (current.includes(wordId)) {
                return current.filter((id) => id !== wordId);
            }

            if (current.length >= MAX_CORRECTION_WORDS) {
                return current;
            }

            return [...current, wordId];
        });
    }

    function clearSelection() {
        if (lockedRef.current || correction || uncertain) {
            return;
        }

        setSelectedWordIds([]);

        setError(null);
    }

    function requestCorrectionPreview() {
        if (
            !session ||
            !script ||
            session.status !== 'reviewing' ||
            session.failure ||
            !session.hasFinalAudio ||
            !selectedWordIds.length ||
            correction ||
            uncertain
        ) {
            return;
        }

        const ids = [...selectedWordIds];

        const revision = session.audioRevision;

        run('correction-preview', async (signal) => {
            const result = await api.previewCorrection(
                ids,

                AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
            );

            signal.throwIfAborted();

            if (
                result.audioRevision !== revision ||
                result.selectedWordCount !== ids.length ||
                result.selectedWords.some((word) => !ids.includes(word.wordId))
            ) {
                await api.dismissCorrection(result.confirmationId, signal);

                throw new Error('Stale correction selection');
            }

            setCorrection({
                preview: result,
            });
        });
    }

    function dismissCorrection() {
        if (!correction || session?.status !== 'reviewing' || uncertain) {
            return;
        }

        const id = correction.preview.confirmationId;

        run('correction-dismiss', async (signal) => {
            await api.dismissCorrection(
                id,

                AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
            );

            signal.throwIfAborted();

            if (correction.proposal) {
                invalidateDictionaryResources();
            }

            setCorrection(null);

            setError(null);

            setRetryAt(undefined);

            setProgress(null);

            setSession((current) =>
                current
                    ? {
                          ...current,
                          status: 'reviewing',
                          currentStep: null,
                          failure: null,
                      }
                    : current,
            );

            // Keep selected words and all existing audio.
        });
    }

    function confirmCorrection(allowDictionaryCreation: boolean) {
        if (
            !correction ||
            correction.proposal ||
            session?.status !== 'reviewing' ||
            session.failure ||
            uncertain ||
            correction.preview.audioRevision !== session.audioRevision
        ) {
            return;
        }

        const { preview } = correction;

        const needsDictionary = preview.dictionary.requiresCreationConfirmation;

        if (needsDictionary && !allowDictionaryCreation) {
            return;
        }

        const consent = needsDictionary && allowDictionaryCreation;

        run('correction-confirm', async (signal) => {
            setCorrection((current) =>
                current
                    ? {
                          ...current,
                          allowDictionaryCreation: consent,
                      }
                    : current,
            );

            setProgress(null);

            openStream();

            const result = await api.confirmCorrection(
                {
                    confirmationId: preview.confirmationId,

                    audioRevision: preview.audioRevision,

                    allowDictionaryCreation: consent,
                },

                signal,
            );

            signal.throwIfAborted();

            closeStream();

            acceptProposal(result);
        });
    }

    function applyCorrection(edits?: PronunciationEdit[]) {
        if (
            !correction?.proposal ||
            session?.status !== 'reviewing' ||
            session.failure ||
            uncertain ||
            correction.preview.audioRevision !== session.audioRevision
        ) {
            return;
        }

        const { preview } = correction;

        run('correction-apply', async (signal) => {
            setProgress(null);

            openStream();

            const result = await api.applyCorrection(
                {
                    confirmationId: preview.confirmationId,

                    audioRevision: preview.audioRevision,
                    ...(edits?.length ? { edits } : {}),
                },

                signal,
            );

            signal.throwIfAborted();

            closeStream();

            acceptAppliedCorrection(result);
        });
    }

    function checkHistory() {
        if (!session || session.status !== 'approved' || uncertain) {
            return;
        }

        const sessionId = session.sessionId;

        const revision = session.audioRevision;

        run('history', async (signal) => {
            const latest = await api.current(
                AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
                true,
            );

            signal.throwIfAborted();

            if (
                latest.sessionId !== sessionId ||
                latest.audioRevision !== revision ||
                latest.status !== 'approved' ||
                !latest.hasFinalAudio
            ) {
                setUncertain(true);
                return;
            }

            setSession(latest);

            if (!latest.history) {
                return;
            }

            setApproval({
                sessionId: latest.sessionId,

                status: 'approved',

                audioRevision: latest.audioRevision,

                history: latest.history,
            });

            if (latest.history.status === 'saved' || latest.history.status === 'removed') {
                void queryClient.invalidateQueries({
                    queryKey: recordingKeys.owner(userId),
                });
            }
        });
    }

    function approve(title?: string) {
        if (
            !session ||
            uncertain ||
            correction ||
            session.failure ||
            selectedWordIds.length > 0 ||
            !session.hasFinalAudio ||
            !['reviewing', 'approved'].includes(session.status)
        ) {
            return;
        }

        if (
            approval &&
            (!approval.history.canRetry || (approval.history.retryAt ?? 0) > Date.now())
        ) {
            return;
        }

        const revision = session.audioRevision;

        run('approve', async (signal) => {
            const latest = await synchronize(signal);

            if (
                latest.audioRevision !== revision ||
                !latest.hasFinalAudio ||
                latest.failure ||
                !['reviewing', 'approved'].includes(latest.status)
            ) {
                setError('تغيّرت نسخة التسجيل. راجع النسخة الحالية قبل اعتمادها.');

                return;
            }

            if (latest.status === 'approved' && !approval) {
                setApproval(null);

                return;
            }

            setApproval(null);

            const result = await api.approve(revision, title, signal);

            signal.throwIfAborted();

            setApproval(result);

            if (result.history.status === 'saved') {
                void queryClient.invalidateQueries({
                    queryKey: recordingKeys.owner(userId),
                });
            }

            setSession({
                ...latest,
                status: 'approved',
                audioRevision: result.audioRevision,
            });

            toast.success('تم اعتماد التسجيل الصوتي.', {
                description: 'يمكنك الآن تنزيل التسجيل بصيغة MP3.',
            });
        });
    }

    function download() {
        if (session?.status !== 'approved' || !session.hasFinalAudio || uncertain) {
            return;
        }

        const revision = session.audioRevision;

        run('download', async (signal) => {
            const latest = await synchronize(signal);

            if (latest.status !== 'approved' || latest.audioRevision !== revision) {
                setError('تغيّرت حالة التسجيل. راجع النسخة الحالية.');

                return;
            }

            const blob = await api.download(signal);

            signal.throwIfAborted();

            const url = URL.createObjectURL(blob);

            const anchor = document.createElement('a');

            anchor.href = url;

            anchor.download = `recording-${revision}.mp3`;

            document.body.appendChild(anchor);

            anchor.click();

            anchor.remove();

            window.setTimeout(() => {
                URL.revokeObjectURL(url);
            }, 60_000);

            setDownloaded(true);

            toast.success('بدأ تنزيل التسجيل.', { description: 'ستجد الملف في تنزيلات المتصفح.' });
        });
    }

    function discard(onSuccess?: () => void) {
        if (session?.status === 'processing' || session?.status === 'generated' || uncertain) {
            return;
        }

        run('discard', async (signal) => {
            if (api.hasSession) {
                try {
                    await api.discard(AbortSignal.any([signal, AbortSignal.timeout(15_000)]));
                } catch (cause) {
                    if (!isMissingSession(cause)) {
                        throw cause;
                    }
                }
            }

            signal.throwIfAborted();

            clearWorkflow();

            setError(null);

            onSuccess?.();
        });
    }

    return {
        api,
        session: operation === 'retry' && session ? { ...session, failure: null } : session,
        refine,
        reviewAndGenerate,
        retake,
        stale,
        preview,
        script,
        approval,
        progress,
        operation,
        error,
        fieldErrors,
        clearFieldError,
        retryAt,
        uncertain,
        streamLost,
        downloaded,

        isPending: operation !== null || mutation.isPending,

        requestPreview,
        dismissPreview,
        confirmGeneration,
        refresh,
        retry,
        restoreScript,

        approve,
        checkHistory,
        download,
        discard,

        correction,

        clipRevisions,
        retakeTarget,
        revoicedIds,

        selectedWordIds,

        toggleWord,

        clearSelection,

        requestCorrectionPreview,

        dismissCorrection,

        confirmCorrection,

        applyCorrection,
    };
}

export type StudioController = ReturnType<typeof useStudio>;
