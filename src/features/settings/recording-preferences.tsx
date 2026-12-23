'use client';
import { fieldMessage } from '@/components/shared/field-error';
import { Spinner } from '@/components/ui/spinner';
import { VoiceRange } from '@/components/shared/voice-controls';

import { useState } from 'react';

import { SlidersHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { getErrorMessage } from '@/lib/api/api-error';

import type { SettingsEditor } from '@/hooks/settings/use-settings-editor';

interface RecordingPreferencesProps {
    editor: SettingsEditor;
}

export function RecordingPreferences({ editor }: RecordingPreferencesProps) {
    const { settings } = editor;

    const [stability, setStability] = useState(Math.round(settings.voiceSettings.stability * 100));

    const [similarity, setSimilarity] = useState(
        Math.round(settings.voiceSettings.similarity_boost * 100),
    );

    const error = editor.errorFor('preferences');
    const stabilityError = fieldMessage(error, 'voiceSettings.stability');
    const similarityError = fieldMessage(error, 'voiceSettings.similarity_boost');

    const changed =
        stability !== Math.round(settings.voiceSettings.stability * 100) ||
        similarity !== Math.round(settings.voiceSettings.similarity_boost * 100);

    function reset() {
        setStability(Math.round(settings.voiceSettings.stability * 100));

        setSimilarity(Math.round(settings.voiceSettings.similarity_boost * 100));

        editor.resetError();
    }

    async function save() {
        await editor.save('preferences', {
            voiceSettings: {
                stability: stability / 100,
                similarity_boost: similarity / 100,
            },
        });
    }

    return (
        <section className="settings-panel" data-unsaved={changed || undefined}>
            <div className="flex items-center gap-3">
                <span className="settings-icon">
                    <SlidersHorizontal aria-hidden="true" />
                </span>

                <h2 className="heading-card">تفضيلات التسجيل</h2>
            </div>

            <VoiceRange
                label="ثبات الصوت"
                value={stability}
                error={stabilityError}
                onChange={(value) => { setStability(value); if (stabilityError) editor.resetError(); }}
                hint="القيم الأعلى تزيد ثبات الأداء، والأقل تسمح بتنوّع النبرة."
            />
            <VoiceRange
                label="التشابه مع الصوت الأصلي"
                value={similarity}
                error={similarityError}
                onChange={(value) => { setSimilarity(value); if (similarityError) editor.resetError(); }}
                hint="تحدّد مدى الحفاظ على خصائص الصوت الأصلي."
            />
            {error && !stabilityError && !similarityError && (
                <p role="alert" className="settings-error">
                    {getErrorMessage(error)}
                </p>
            )}

            <div className="flex flex-wrap gap-3">
                {changed && (
                    <Button variant="outline" className="min-h-12" onClick={reset}>
                        تراجع
                    </Button>
                )}

                <Button
                    className="min-h-12"
                    disabled={!changed || editor.isPending}
                    title="حفظ تفضيلات التسجيل"
                    onClick={() => void save()}
                >
                    {editor.isPending && editor.activeArea === 'preferences' ? (
                        <>
                            <Spinner />
                            جارٍ الحفظ...
                        </>
                    ) : (
                        'حفظ التفضيلات'
                    )}
                </Button>
            </div>
        </section>
    );
}
