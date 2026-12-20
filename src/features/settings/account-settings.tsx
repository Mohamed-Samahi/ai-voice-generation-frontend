'use client';

import { ProviderForm } from './provider-form';
import { PersonalTags } from './personal-tags';

import {
    RecordingPreferences,
} from './recording-preferences';

import {
    DictionaryManager,
} from '@/features/audio/dictionary-manager';

import {
    VoiceSelector,
} from '@/features/audio/voice-selector';

import { Button } from '@/components/ui/button';

import {
    useSettingsEditor,
} from '@/hooks/settings/use-settings-editor';

import type { Settings } from './settings.schema';

interface AccountSettingsProps {
    userId: string;
    settings: Settings;
}

export function AccountSettings({
    userId,
    settings,
}: AccountSettingsProps) {
    const editor = useSettingsEditor(userId, settings);

    const elevenLabsConnected =
        settings.onboarding.elevenLabsConfigured;

    const verification =
        settings.verification.elevenLabsVoicesReadAt;

    return (
        <div className="section-content">
            {editor.refreshRequired && (
                <div role="alert" className="settings-panel">
                    <p>
                        تعذّر تحديث حالة الحساب.
                    </p>

                    <Button
                        className="min-h-11"
                        onClick={() => void editor.refresh()}
                    >
                        إعادة تحميل الإعدادات
                    </Button>
                </div>
            )}

            <fieldset
                disabled={
                    editor.isPending ||
                    editor.refreshRequired
                }
                aria-busy={editor.isPending}
                className="section-content"
            >
                <div className="settings-grid">
                    <ProviderForm
                        provider="geminiApiKey"
                        editor={editor}
                    />

                    <ProviderForm
                        provider="elevenLabsApiKey"
                        editor={editor}
                    />
                </div>

                {elevenLabsConnected && (
                    <div className="settings-grid">
                        <VoiceSelector
                            key={`voice-${verification}-${settings.selectedVoiceId}`}
                            editor={editor}
                        />

                        <DictionaryManager
                            key={`dictionary-${verification}-${settings.dictionaryId}`}
                            editor={editor}
                        />
                    </div>
                )}

                <div className="settings-grid">
                    <RecordingPreferences
                        key={[
                            settings.voiceSettings.stability,
                            settings.voiceSettings
                                .similarity_boost,
                            settings.deliveryStyle,
                        ].join('-')}
                        editor={editor}
                    />

                    <PersonalTags editor={editor} />
                </div>
            </fieldset>
        </div>
    );
}