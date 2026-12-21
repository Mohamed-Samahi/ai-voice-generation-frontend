'use client';

import { useState } from 'react';

import {
    AudioLines,
    LoaderCircle,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useVoices } from '@/hooks/audio/use-audio-resources';

import type { SettingsEditor } from '@/hooks/settings/use-settings-editor';

import type { Settings } from '@/features/settings/settings.schema';

import { getErrorMessage } from '@/lib/api/api-error';

import {
    getVoicePreviewUrl,
} from '@/lib/voice-preview';

interface VoiceSelectorProps {
    editor: SettingsEditor;
    onboarding?: boolean;
    onSaved?: (settings: Settings) => void;
}

export function VoiceSelector({
    editor,
    onboarding = false,
    onSaved,
}: VoiceSelectorProps) {
    const { settings, userId } = editor;

    const voices = useVoices(userId, settings);

    const [selected, setSelected] = useState(
        settings.selectedVoiceId ?? '',
    );

    const error = editor.errorFor('voice');

    const currentVoice = voices.data?.voices.find(
        (voice) => voice.id === selected,
    );

    const previewUrl = getVoicePreviewUrl(
        currentVoice?.previewUrl,
    );

    async function saveVoice() {
        if (!selected) {
            return;
        }

        if (selected === settings.selectedVoiceId) {
            onSaved?.(settings);
            return;
        }

        const saved = await editor.save('voice', {
            selectedVoiceId: selected,
        });

        if (saved) {
            onSaved?.(saved);
        }
    }

    return (
        <section
            className="settings-panel"
            data-unsaved={
                Boolean(
                    selected &&
                    selected !== settings.selectedVoiceId,
                ) || undefined
            }
        >
            <div className="flex items-center gap-3">
                <span className="settings-icon">
                    <AudioLines aria-hidden="true" />
                </span>

                <h2 className="heading-card">
                    اختيار الصوت
                </h2>
            </div>

            <p className="body-text">
                اختر الصوت الذي تريد استخدامه في تسجيلاتك.
            </p>

            {settings.selectedVoiceId && (
                <p className="bg-primary-50 text-primary-950 rounded-xl p-4">
                    الصوت الحالي —{' '}
                    <bdi>
                        {settings.selectedVoiceName ??
                            settings.selectedVoiceId}
                    </bdi>
                </p>
            )}

            <Button
                variant="outline"
                className="min-h-12"
                disabled={
                    voices.isFetching || editor.isPending
                }
                title="تحميل الأصوات المتاحة من ElevenLabs"
                onClick={() => void voices.refetch()}
            >
                {voices.isFetching && (
                    <LoaderCircle
                        aria-hidden="true"
                        className="animate-spin motion-reduce:animate-none"
                    />
                )}

                {voices.isFetching
                    ? 'جارٍ تحميل الأصوات...'
                    : voices.isError
                        ? 'إعادة المحاولة'
                        : voices.data
                            ? 'تحديث الأصوات'
                            : 'عرض الأصوات'}
            </Button>

            {voices.isError && (
                <p role="alert" className="settings-error">
                    {getErrorMessage(voices.error)}
                </p>
            )}

            {voices.data && !voices.isError && (
                <>
                    {voices.data.voices.length === 0 ? (
                        <p role="status" className="body-text">
                            لا توجد أصوات متاحة في حسابك حاليًا.
                        </p>
                    ) : (
                        <>
                            <label
                                htmlFor="selected-voice"
                                className="font-medium"
                            >
                                الصوت
                            </label>

                            <select
                                id="selected-voice"
                                className="settings-select"
                                value={selected}
                                title="اختر صوت التسجيل"
                                disabled={editor.isPending}
                                onChange={(event) => {
                                    setSelected(
                                        event.target.value,
                                    );

                                    editor.resetError();
                                }}
                            >
                                <option value="">
                                    اختر صوتًا
                                </option>

                                {voices.data.voices.map(
                                    (voice) => (
                                        <option
                                            key={voice.id}
                                            value={voice.id}
                                        >
                                            {voice.name}
                                        </option>
                                    ),
                                )}
                            </select>

                            {currentVoice && previewUrl && (
                                <audio
                                    key={currentVoice.id}
                                    controls
                                    preload="none"
                                    className="w-full"
                                    aria-label={`معاينة صوت ${currentVoice.name}`}
                                    title={`معاينة صوت ${currentVoice.name}`}
                                    src={previewUrl}
                                />
                            )}
                        </>
                    )}
                </>
            )}

            {error && (
                <p role="alert" className="settings-error">
                    {getErrorMessage(error)}
                </p>
            )}

            {selected && (
                <Button
                    className="min-h-12"
                    disabled={
                        editor.isPending ||
                        voices.isFetching ||
                        Boolean(
                            voices.data && !currentVoice,
                        ) ||
                        (!onboarding &&
                            selected === settings.selectedVoiceId)
                    }
                    title="حفظ الصوت المختار"
                    onClick={() => void saveVoice()}
                >
                    {editor.isPending &&
                        editor.activeArea === 'voice'
                        ? 'جارٍ الحفظ...'
                        : onboarding
                            ? settings.dictionaryId
                                ? 'حفظ الصوت وفتح الاستوديو'
                                : 'المتابعة دون قاموس'
                            : 'حفظ الصوت'}
                </Button>
            )}
        </section>
    );
}