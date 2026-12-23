'use client';
import { fieldMessage } from '@/components/shared/field-error';
import {Spinner} from '@/components/ui/spinner';
import { ResourceSelect } from '@/components/shared/voice-controls';

import { useState } from 'react';

import {
    AudioLines,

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
    const message = fieldMessage(error, 'selectedVoiceId') ?? (error ? getErrorMessage(error) : undefined);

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
            id="voice" className="settings-panel"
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

            {voices.isFetching && <div role="status" className="h-11 animate-pulse rounded-lg bg-muted"><span className="sr-only">جارٍ التحميل</span></div>}
  {voices.isError && <Button variant="outline" disabled={voices.isFetching} onClick={()=>void voices.refetch()}>إعادة المحاولة</Button>}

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

                            <ResourceSelect id="selected-voice" error={message} value={selected} disabled={editor.isPending} onChange={value=>{setSelected(value);editor.resetError()}} placeholder="اختر صوتًا" options={voices.data.voices}/>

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

            {error && (!voices.data?.voices.length || voices.isError) && (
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
                        ? <><Spinner/>جارٍ الحفظ...</>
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
