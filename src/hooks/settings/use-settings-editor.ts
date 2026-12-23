'use client';

import { useRef, useState } from 'react';

import {
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';

import { toast } from '@/components/ui/toast';

import {
    getSettings,
    settingsKeys,
    updateSettings,
} from '@/features/settings/settings.api';

import {
    audioKeys,
    createDictionary,
    recoverDictionary,
} from '@/features/audio/audio.api';

import { authKeys } from '@/features/auth/auth.api';

import type { AuthSession } from '@/features/auth/auth.schema';

import type {
    Settings,
    UpdateSettings,
} from '@/features/settings/settings.schema';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

type SettingsArea =
    | 'geminiApiKey'
    | 'elevenLabsApiKey'
    | 'voice'
    | 'dictionary'
    | 'preferences'
    | 'tags';

type SettingsCommand =
    | UpdateSettings
    | 'create-dictionary'
    | 'recover-dictionary';

export function useSettingsEditor(
    userId: string,
    settings: Settings,
) {
    const queryClient = useQueryClient();

    const commandRef = useRef<SettingsCommand | null>(null);

    const lockedRef = useRef(false);

    const [area, setArea] = useState<SettingsArea | null>(
        null,
    );

    const [refreshError, setRefreshError] =
        useState<string | null>(null);

    const refreshRequired = refreshError !== null;

    const queryKey = settingsKeys.current(userId);

    function isCurrentOwner() {
        const session =
            queryClient.getQueryData<AuthSession | null>(
                authKeys.me(),
            );

        return session?.user.id === userId;
    }

    async function refresh() {
        try {
            await queryClient.cancelQueries({
                queryKey,
                exact: true,
            });

            const latest = await getSettings({
                expectedUserId: userId,

                signal: AbortSignal.timeout(15_000),
            });

            if (!isCurrentOwner()) {
                return;
            }

            queryClient.setQueryData(queryKey, latest);

            setRefreshError(null);

            return latest;
        } catch (error) {
            if (isCurrentOwner()) {
                setRefreshError(getErrorMessage(error));
            }
        }
    }

    const mutation = useMutation({
        mutationKey: settingsKeys.update(userId),

        retry: false,

        gcTime: 0,

        networkMode: 'always',

        mutationFn: async () => {
            const command = commandRef.current;

            commandRef.current = null;

            if (!command || !isCurrentOwner()) {
                throw new Error('Invalid settings operation');
            }

            await queryClient.cancelQueries({
                queryKey,
                exact: true,
            });

            if (
                command === 'create-dictionary' ||
                command === 'recover-dictionary'
            ) {
                try {
                    const result =
                        command === 'create-dictionary'
                            ? await createDictionary(
                                userId,
                                settings.settingsRevision,
                            )
                            : await recoverDictionary(
                                userId,
                                settings.settingsRevision,
                            );

                    await queryClient.resetQueries({
                        queryKey: audioKeys.dictionaries(
                            userId,
                            settings.verification
                                .elevenLabsVoicesReadAt,
                        ),
                        exact: true,
                    });

                    const latest = await refresh();

                    if (latest) {
                        toast.success('تم تحديث قاموس النطق',{description:result.message});
                    }

                    return latest;
                } catch (error) {
                    // The backend may have reserved or created
                    // a dictionary before the request failed.
                    await refresh();

                    await queryClient.resetQueries({
                        queryKey: audioKeys.dictionaries(
                            userId,
                            settings.verification
                                .elevenLabsVoicesReadAt,
                        ),
                        exact: true,
                    });

                    throw error;
                }
            }

            try {
                const saved = await updateSettings(
                    userId,
                    command,
                );

                if (!isCurrentOwner()) {
                    return;
                }

                if ('elevenLabsApiKey' in command) {
                    await queryClient.cancelQueries({
                        queryKey: audioKeys.owner(userId),
                    });

                    queryClient.removeQueries({
                        queryKey: audioKeys.owner(userId),
                    });
                }

                queryClient.setQueryData(queryKey, saved);

                toast.success('تم حفظ الإعدادات',{description:'ستُستخدم اختياراتك في التسجيلات الجديدة.'});

                return saved;
            } catch (error) {
                if (
                    !(error instanceof ApiError) ||
                    error.code === 'SETTINGS_CONFLICT' ||
                    error.status === 409
                ) {
                    await refresh();
                }

                throw error;
            }
        },

        onSettled: () => {
            commandRef.current = null;
            lockedRef.current = false;
        },
    });

    async function save(
        target: SettingsArea,
        command: SettingsCommand,
    ): Promise<Settings | undefined> {
        if (
            lockedRef.current ||
            refreshRequired ||
            !isCurrentOwner()
        ) {
            return;
        }

        lockedRef.current = true;

        setArea(target);

        commandRef.current = command;

        try {
            return await mutation.mutateAsync();
        } catch {
            toast.error('تعذّر حفظ التغييرات', {description:'تحقّق من الحقول الموضحة في الإعدادات.'});
            return;
        }
    }

    function errorFor(target: SettingsArea) {
        return area === target ? mutation.error : null;
    }

    return {
        userId,
        settings,
        save,
        refresh,
        refreshRequired,
        refreshError,
        errorFor,
        resetError: mutation.reset,
        isPending: mutation.isPending,
        activeArea: area,
    };
}

export type SettingsEditor = ReturnType<
    typeof useSettingsEditor
>;
