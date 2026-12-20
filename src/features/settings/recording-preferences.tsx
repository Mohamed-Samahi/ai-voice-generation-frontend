'use client';

import { useState } from 'react';

import { SlidersHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { getErrorMessage } from '@/lib/api/api-error';

import type { SettingsEditor } from '@/hooks/settings/use-settings-editor';

import {
    deliveryStyleSchema,
} from './settings.schema';

interface RecordingPreferencesProps {
    editor: SettingsEditor;
}

export function RecordingPreferences({
    editor,
}: RecordingPreferencesProps) {
    const { settings } = editor;

    const [stability, setStability] = useState(
        Math.round(settings.voiceSettings.stability * 100),
    );

    const [similarity, setSimilarity] = useState(
        Math.round(
            settings.voiceSettings.similarity_boost * 100,
        ),
    );

    const [style, setStyle] = useState(
        settings.deliveryStyle,
    );

    const error = editor.errorFor('preferences');

    const changed =
        stability !==
        Math.round(
            settings.voiceSettings.stability * 100,
        ) ||
        similarity !==
        Math.round(
            settings.voiceSettings.similarity_boost *
            100,
        ) ||
        style !== settings.deliveryStyle;

    function reset() {
        setStability(
            Math.round(
                settings.voiceSettings.stability * 100,
            ),
        );

        setSimilarity(
            Math.round(
                settings.voiceSettings.similarity_boost *
                100,
            ),
        );

        setStyle(settings.deliveryStyle);

        editor.resetError();
    }

    async function save() {
        await editor.save('preferences', {
            voiceSettings: {
                stability: stability / 100,
                similarity_boost: similarity / 100,
            },

            deliveryStyle: style,
        });
    }

    return (
        <section
            className="settings-panel"
            data-unsaved={changed || undefined}
        >
            <div className="flex items-center gap-3">
                <span className="settings-icon">
                    <SlidersHorizontal aria-hidden="true" />
                </span>

                <h2 className="heading-card">
                    تفضيلات التسجيل
                </h2>
            </div>

            <div className="space-y-3">
                <label
                    htmlFor="delivery-style"
                    className="font-medium"
                >
                    أسلوب الإلقاء
                </label>

                <select
                    id="delivery-style"
                    className="settings-select"
                    title="اختر أسلوب الإلقاء الافتراضي"
                    value={style}
                    onChange={(event) =>
                        setStyle(
                            deliveryStyleSchema.parse(
                                event.target.value,
                            ),
                        )
                    }
                >
                    {settings.deliveryStyles.map(
                        (option) => (
                            <option
                                key={option.id}
                                value={option.id}
                            >
                                {option.label}
                            </option>
                        ),
                    )}
                </select>

                <p className="text-muted-foreground text-sm leading-7">
                    يختار الوضع التلقائي أسلوبًا مناسبًا
                    لمعنى النص وسياقه.
                </p>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                    <label
                        htmlFor="stability"
                        className="font-medium"
                    >
                        ثبات الصوت
                    </label>

                    <output
                        htmlFor="stability"
                        dir="ltr"
                        className="text-primary-700 font-semibold"
                    >
                        {stability}%
                    </output>
                </div>

                <input
                    id="stability"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={stability}
                    title="ضبط ثبات الصوت"
                    aria-valuetext={`${stability}%`}
                    aria-describedby="stability-help"
                    onChange={(event) =>
                        setStability(
                            Number(event.target.value),
                        )
                    }
                />

                <p
                    id="stability-help"
                    className="text-muted-foreground text-sm leading-7"
                >
                    القيم الأعلى تساعد على ثبات الأداء،
                    والقيم الأقل تسمح بتنوع أكبر في النبرة.
                </p>
            </div>

            <div className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                    <label
                        htmlFor="similarity"
                        className="font-medium"
                    >
                        التشابه مع الصوت الأصلي
                    </label>

                    <output
                        htmlFor="similarity"
                        dir="ltr"
                        className="text-primary-700 font-semibold"
                    >
                        {similarity}%
                    </output>
                </div>

                <input
                    id="similarity"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={similarity}
                    title="ضبط التشابه مع الصوت الأصلي"
                    aria-valuetext={`${similarity}%`}
                    aria-describedby="similarity-help"
                    onChange={(event) =>
                        setSimilarity(
                            Number(event.target.value),
                        )
                    }
                />

                <p
                    id="similarity-help"
                    className="text-muted-foreground text-sm leading-7"
                >
                    تحدد مدى محاولة الحفاظ على خصائص الصوت
                    الأصلي أثناء التوليد.
                </p>
            </div>

            {error && (
                <p role="alert" className="settings-error">
                    {getErrorMessage(error)}
                </p>
            )}

            <div className="flex flex-wrap gap-3">
                <Button
                    className="min-h-12"
                    disabled={!changed || editor.isPending}
                    title="حفظ تفضيلات التسجيل"
                    onClick={() => void save()}
                >
                    {editor.isPending &&
                        editor.activeArea === 'preferences'
                        ? 'جارٍ الحفظ...'
                        : 'حفظ التفضيلات'}
                </Button>

                {changed && (
                    <Button
                        variant="outline"
                        className="min-h-12"
                        onClick={reset}
                    >
                        تراجع
                    </Button>
                )}
            </div>
        </section>
    );
}