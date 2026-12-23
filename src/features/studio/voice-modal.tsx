'use client';
import { getErrorMessage } from '@/lib/api/api-error';
import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogHeader,
    DialogTitle,
    DialogContent,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { ResourceSelect, VoiceRange } from '@/components/shared/voice-controls';
import { useVoices, useDictionaries } from '@/hooks/audio/use-audio-resources';
import type { Settings } from '@/features/settings/settings.schema';
import type { GenerationInput } from './studio.schema';

export function VoiceModal({
    userId,
    settings,
    input,
    prepared,
    onSave,
    onClose,
}: {
    userId: string;
    settings: Settings;
    input: GenerationInput;
    prepared: boolean;
    onSave: (value: GenerationInput) => void;
    onClose: () => void;
}) {
    const voices = useVoices(userId, settings);
    const dictionaries = useDictionaries(userId, settings);
    const [voice, setVoice] = useState(
        input.voice ?? {
            selectedVoiceId: settings.selectedVoiceId ?? '',
            dictionaryId: settings.dictionaryId,
            voiceSettings: settings.voiceSettings,
        },
    );
    const [tags, setTags] = useState(input.requiredTagIds);
    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <DialogContent dir="rtl">
                <DialogHeader>
                    <SlidersHorizontal aria-hidden />
                    <DialogTitle>إعدادات الصوت</DialogTitle>
                    <DialogDescription>
                        تسري اختياراتك على هذا التسجيل فقط. لإدارة الحساب انتقل إلى{' '}
                        <Link href="/settings" className="underline">
                            الإعدادات
                        </Link>
                        .
                    </DialogDescription>
                </DialogHeader>
                {voices.isLoading || dictionaries.isLoading ? (
                    <div role="status" className="h-32 animate-pulse rounded-lg bg-muted" />
                ) : (
                    <>
                        {voices.isError || dictionaries.isError ? (
                            <div>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        if (voices.isError) void voices.refetch();
                                        if (dictionaries.isError) void dictionaries.refetch();
                                    }}
                                >
                                    إعادة المحاولة
                                </Button>
                            </div>
                        ) : null}
                        <label htmlFor="studio-voice">الصوت</label>
                        <ResourceSelect
                            id="studio-voice"
                            error={voices.isError ? getErrorMessage(voices.error) : undefined}
                            placeholder="اختر الصوت"
                            value={voice.selectedVoiceId}
                            options={voices.data?.voices ?? []}
                            disabled={!voices.data}
                            onChange={(selectedVoiceId) => setVoice({ ...voice, selectedVoiceId })}
                        />
                        <label htmlFor="studio-dictionary">قاموس النطق للشرح</label>
                        <ResourceSelect
                            id="studio-dictionary"
                            error={dictionaries.isError ? getErrorMessage(dictionaries.error) : undefined}
                            placeholder="اختر القاموس"
                            value={voice.dictionaryId ?? 'none'}
                            options={[
                                { id: 'none', name: 'دون قاموس' },
                                ...(dictionaries.data?.dictionaries ?? []),
                            ]}
                            disabled={!dictionaries.data}
                            onChange={(id) =>
                                setVoice({ ...voice, dictionaryId: id === 'none' ? null : id })
                            }
                        />
                    </>
                )}
                {(['stability', 'similarity_boost'] as const).map((key) => (
                    <VoiceRange
                        key={key}
                        label={key === 'stability' ? 'ثبات الصوت' : 'التشابه مع الصوت الأصلي'}
                        value={Math.round(voice.voiceSettings[key] * 100)}
                        onChange={(v) =>
                            setVoice({
                                ...voice,
                                voiceSettings: { ...voice.voiceSettings, [key]: v / 100 },
                            })
                        }
                    />
                ))}
                {!prepared && (
                    <details>
                        <summary>توجيهات مطلوبة ({tags.length})</summary>
                        <div className="flex flex-wrap gap-2 pt-3">
                            {[...settings.builtInTags, ...settings.personalTags].map(
                                ({ id, label }) => (
                                    <Button
                                        key={id}
                                        size="sm"
                                        aria-pressed={tags.includes(id)}
                                        variant={tags.includes(id) ? 'default' : 'outline'}
                                        onClick={() =>
                                            setTags(
                                                tags.includes(id)
                                                    ? tags.filter((t) => t !== id)
                                                    : [...tags, id],
                                            )
                                        }
                                    >
                                        <bdi>{label}</bdi>
                                    </Button>
                                ),
                            )}
                        </div>
                    </details>
                )}
                <DialogFooter>
                    <Button
                        disabled={!voice.selectedVoiceId}
                        onClick={() => {
                            onSave({ ...input, voice, requiredTagIds: tags });
                            onClose();
                        }}
                    >
                        تطبيق
                    </Button>
                    <Button variant="outline" onClick={onClose}>
                        إلغاء
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
