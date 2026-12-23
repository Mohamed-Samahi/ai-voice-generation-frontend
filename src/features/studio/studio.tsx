'use client';
import { DoorOpen } from 'lucide-react';

import { useState } from 'react';

import dynamic from 'next/dynamic';

import Link from 'next/link';

import { Button } from '@/components/ui/button';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { useVoices, useDictionaries } from '@/hooks/audio/use-audio-resources';
import { VoiceModal } from './voice-modal';
import { ScriptReview } from './script-review';
import { Progress } from '@/components/ui/progress';
import { ConfirmAction } from '@/components/shared/confirm-action';

import { useSettings } from '@/hooks/settings/use-settings';

import { useAuthSession } from '@/hooks/auth/use-auth-session';

import { useStudio } from '@/hooks/studio/use-studio';

import { useLeaveGuard } from '@/hooks/use-leave-guard';

import type { Settings } from '@/features/settings/settings.schema';

import type { GenerationInput } from './studio.schema';

import { ScriptEditor } from './script-editor';

import { GenerationPreviewDialog } from './generation-preview';

import { GenerationProgress } from './generation-progress';

const RecordingReview = dynamic(
    () => import('./recording-review').then((module) => module.RecordingReview),
    {
        loading: () => <p role="status">جارٍ تجهيز مشغّل التسجيل...</p>,
    },
);

function initialInput(settings: Settings): GenerationInput {
    return {
        title: '',
        hadeeth: '',
        text: '',

        deliveryStyle: 'auto',
        voice: settings.selectedVoiceId
            ? {
                  selectedVoiceId: settings.selectedVoiceId,
                  dictionaryId: settings.dictionaryId,
                  voiceSettings: settings.voiceSettings,
              }
            : undefined,

        requiredTagIds: settings.personalTags
            .filter((tag) => tag.requiredByDefault)
            .map((tag) => tag.id),
    };
}

interface StudioWorkspaceProps {
    userId: string;
    settings: Settings;
    limit: number;
}

function StudioWorkspace({ userId, settings, limit }: StudioWorkspaceProps) {
    const studio = useStudio(userId);
    const voices = useVoices(userId, settings);
    useDictionaries(userId, settings);

    const [settingsOpen, setSettingsOpen] = useState(false);

    const [input, setInput] = useState<GenerationInput>(() => initialInput(settings));

    const [back, setBack] = useState(false);
    const [source, setSource] = useState('');
    const fingerprint = JSON.stringify([
        input.title,
        input.hadeeth,
        input.text,
        input.requiredTagIds,
    ]);
    const status = studio.session?.status;

    const correcting = Boolean(studio.correction);

    const generating =
        !correcting &&
        (['generate', 'prepare', 'retry'].includes(studio.operation ?? '') ||
            status === 'processing' ||
            status === 'generated');
    const reviewing =
        Boolean(studio.session?.hasFinalAudio) && !generating && (!studio.uncertain || correcting);
    const prepared = Boolean(studio.script && status === 'prepared' && !studio.uncertain);
    const editing =
        (!status || status === 'idle' || (back && prepared)) && !generating && !studio.uncertain;
    const step = reviewing
        ? 3
        : editing || studio.operation === 'prepare' || !studio.script
          ? 1
          : 2;
    const hasDraft = Boolean(input.title || input.hadeeth || input.text);

    const dirty = !studio.downloaded && (hasDraft || Boolean(studio.session));

    const workflowBusy =
        generating || studio.isPending || studio.uncertain || status === 'processing';

    const guard = useLeaveGuard({
        dirty,
        busy: workflowBusy,
    });

    function reset() {
        studio.discard(() => {
            setBack(false);
            setInput(initialInput(settings));

            window.scrollTo({ top: 0 });
        });
    }

    function restartWithDraft() {
        studio.discard(() => {
            setBack(false);
            setInput((current) => ({
                ...initialInput(settings),
                title: current.title,
                hadeeth: current.hadeeth,
                text: current.text,
            }));

            window.scrollTo({ top: 0 });
        });
    }

    function requestPreview() {
        if (prepared) {
            setBack(false);
            return;
        }
        setSource(fingerprint);
        const availableIds = new Set([
            ...settings.builtInTags.map((tag) => tag.id),
            ...settings.personalTags.map((tag) => tag.id),
        ]);

        studio.requestPreview({
            ...input,

            requiredTagIds: input.requiredTagIds.filter((id) => availableIds.has(id)),
        });
    }

    return (
        <div className="section-content">
            <header className="section-header">
                <span className="heading-label">الاستوديو الصوتي</span>

                <h1 className="heading-section">
                    {reviewing ? 'راجع تسجيلك الصوتي' : 'أنشئ تسجيلك الصوتي'}
                </h1>
            </header>

            <div className="space-y-2" aria-live="polite">
                <div className="step-labels">
                    {['النص', 'المراجعة', 'التسجيل'].map((label, i) => (
                        <span
                            key={label}
                            data-reached={step >= i + 1}
                            aria-current={step === i + 1 ? 'step' : undefined}
                        >
                            <b>{(i + 1).toLocaleString('ar-EG')}</b>
                            {label}
                        </span>
                    ))}
                </div>
                <Progress value={(step * 100) / 3} aria-label="تقدّم التسجيل" />
                <p className="text-sm">
                    {step === 1
                        ? '١ من ٣ · أدخل النص، ثم راجع توجيهات الإلقاء.'
                        : step === 2
                          ? '٢ من ٣ · عدّل النص، ثم ابدأ التوليد الصوتي.'
                          : '٣ من ٣ · استمع إلى التسجيل وصحّح النطق قبل الاعتماد.'}
                </p>
            </div>
            {editing && (
                <>
                    {!settings.onboarding.readyForGeneration ? (
                        <section className="studio-panel">
                            <h2 className="heading-card">أكمل إعداد حسابك</h2>

                            <p className="body-text">
                                {!settings.onboarding.geminiConfigured
                                    ? 'اربط حساب Gemini لتجهيز النصوص وإضافة التشكيل وعلامات الأداء.'
                                    : !settings.onboarding.elevenLabsConfigured
                                      ? 'اربط حساب ElevenLabs لتتمكن من توليد التسجيلات الصوتية.'
                                      : !settings.onboarding.voiceSelected
                                        ? 'اختر الصوت الذي ترغب في استخدامه لتوليد تسجيلاتك.'
                                        : 'راجع إعدادات حسابك لإكمال خطوات الإعداد.'}
                            </p>

                            {hasDraft ? (
                                <Button className="min-h-12" onClick={() => setSettingsOpen(true)}>
                                    مراجعة الإعدادات
                                </Button>
                            ) : (
                                <Button asChild className="min-h-12">
                                    <Link
                                        href={
                                            settings.onboarding.elevenLabsConfigured &&
                                            settings.onboarding.geminiConfigured
                                                ? '/settings#voice'
                                                : '/setup'
                                        }
                                    >
                                        {settings.onboarding.elevenLabsConfigured &&
                                        settings.onboarding.geminiConfigured
                                            ? 'اختيار الصوت في الإعدادات'
                                            : 'إكمال الإعداد'}
                                    </Link>
                                </Button>
                            )}
                        </section>
                    ) : (
                        <ScriptEditor
                            voiceName={
                                voices.data?.voices.find(
                                    (voice) => voice.id === input.voice?.selectedVoiceId,
                                )?.name
                            }
                            input={input}
                            settings={settings}
                            limit={limit}
                            pending={studio.isPending}
                            onChange={setInput}
                            onPreview={requestPreview}
                            resume={prepared}
                            sourceChanged={prepared && fingerprint !== source}
                            onReplace={() =>
                                studio.discard(() => {
                                    setBack(false);
                                    setSource('');
                                })
                            }
                            onSettings={() => setSettingsOpen(true)}
                        />
                    )}

                    {studio.error && !studio.preview && (
                        <p role="alert" className="settings-error">
                            {studio.error}
                        </p>
                    )}
                </>
            )}

            {studio.preview && (
                <GenerationPreviewDialog
                    key={studio.preview.confirmationId}
                    preview={studio.preview}
                    pending={studio.isPending}
                    error={studio.error}
                    onConfirm={studio.confirmGeneration}
                    onDismiss={studio.dismissPreview}
                />
            )}

            {studio.script && !reviewing && (
                <div hidden={!prepared || editing || generating}>
                    <ScriptReview
                        key={studio.script.scriptRevision}
                        studio={studio}
                        script={studio.script}
                        voice={input.voice}
                        onSettings={() => setSettingsOpen(true)}
                        onBack={() => setBack(true)}
                    />
                </div>
            )}
            {!editing && !reviewing && (!prepared || generating) && (
                <GenerationProgress
                    key={studio.session?.failure?.id ?? 'run'}
                    studio={studio}
                    onSettings={() => setSettingsOpen(true)}
                />
            )}

            {reviewing && (
                <RecordingReview
                    key={studio.session?.sessionId}
                    initialTitle={input.title.length <= 120 ? input.title.trim() : ''}
                    studio={studio}
                    onSettings={() => setSettingsOpen(true)}
                />
            )}

            {studio.session && !workflowBusy && !studio.preview && !studio.correction && (
                <div className="studio-actions">
                    {status === 'failed' && (
                        <ConfirmAction
                            trigger={<Button variant="outline">بدء جلسة جديدة بالنص نفسه</Button>}
                            title="بدء جلسة جديدة"
                            description="سيتم الاحتفاظ بالنص والتخلّي عن المقاطع المؤقتة. سيتطلب التوليد الجديد تأكيدًا آخر."
                            confirmLabel="الاحتفاظ بالنص والمتابعة"
                            onConfirm={restartWithDraft}
                        />
                    )}

                    <ConfirmAction
                        trigger={
                            <Button variant="outline" title="إنهاء الجلسة الحالية وبدء تسجيل جديد">
                                تسجيل جديد
                            </Button>
                        }
                        title="بدء تسجيل جديد"
                        description="سيتم حذف الجلسة المؤقتة الحالية. تأكد من تنزيل التسجيل إذا كنت ترغب في الاحتفاظ به."
                        confirmLabel="بدء تسجيل جديد"
                        onConfirm={reset}
                    />
                </div>
            )}

            {settingsOpen && (
                <VoiceModal
                    userId={userId}
                    settings={settings}
                    input={input}
                    prepared={prepared}
                    onClose={() => setSettingsOpen(false)}
                    onSave={setInput}
                />
            )}
            <AlertDialog
                open={guard.open}
                onOpenChange={(open) => {
                    if (!open && studio.operation !== 'discard') {
                        guard.stay();
                    }
                }}
            >
                <AlertDialogContent dir="rtl">
                    <AlertDialogHeader>
                        <DoorOpen aria-hidden />
                        <AlertDialogTitle>
                            {guard.local ? 'تغييرات غير محفوظة' : 'مغادرة الاستوديو'}
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            {guard.saving
                                ? 'انتظر حتى يكتمل حفظ الإعدادات.'
                                : guard.local
                                  ? 'ستفقد تعديلات الإعدادات التي لم تحفظها. سيبقى النص المكتوب متاحًا.'
                                  : workflowBusy
                                    ? 'توجد عملية قيد التنفيذ أو تحتاج إلى التحقق من حالتها. انتظر قبل مغادرة الاستوديو.'
                                    : 'ستفقد النص والمقاطع المؤقتة وأي تغييرات غير محفوظة. هل تريد مغادرة الاستوديو؟'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    {studio.error && !guard.local && (
                        <p role="alert" className="settings-error">
                            {studio.error}
                        </p>
                    )}

                    <AlertDialogFooter>
                        {!guard.saving && (guard.local || !workflowBusy) && (
                            <AlertDialogAction
                                className="min-h-11"
                                title="التخلّي عن التغييرات والمتابعة"
                                onClick={(event) => {
                                    event.preventDefault();

                                    if (guard.local) {
                                        guard.leave();
                                        return;
                                    }

                                    studio.discard(guard.leave);
                                }}
                            >
                                {guard.local ? 'إغلاق دون حفظ' : 'التخلّي والمغادرة'}
                            </AlertDialogAction>
                        )}
                        <AlertDialogCancel
                            className="min-h-11"
                            disabled={studio.operation === 'discard'}
                            title="إلغاء المغادرة"
                        >
                            البقاء
                        </AlertDialogCancel>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

interface StudioProps {
    limit: number;
}

export function Studio({ limit }: StudioProps) {
    const { data: session } = useAuthSession();

    const { data: settings } = useSettings();

    if (!session || !settings) {
        return null;
    }

    return (
        <StudioWorkspace
            key={session.user.id}
            userId={session.user.id}
            settings={settings}
            limit={limit}
        />
    );
}
