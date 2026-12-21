'use client';

import {
    useState,
} from 'react';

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

import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';

import {
    ConfirmAction,
} from '@/components/shared/confirm-action';

import { useSettings } from '@/hooks/settings/use-settings';

import { useAuthSession } from '@/hooks/auth/use-auth-session';

import { useStudio } from '@/hooks/studio/use-studio';

import {
    useLeaveGuard,
} from '@/hooks/use-leave-guard';

import type {
    Settings,
} from '@/features/settings/settings.schema';

import type {
    GenerationInput,
} from './studio.schema';

import { ScriptEditor } from './script-editor';

import {
    GenerationPreviewDialog,
} from './generation-preview';

import {
    GenerationProgress,
} from './generation-progress';

const AccountSettings = dynamic(
    () =>
        import(
            '@/features/settings/account-settings'
        ).then((module) => module.AccountSettings),
);

const RecordingReview = dynamic(
    () =>
        import('./recording-review').then(
            (module) => module.RecordingReview,
        ),
    {
        loading: () => (
            <p role="status">
                جارٍ تجهيز مشغّل التسجيل...
            </p>
        ),
    },
);

function initialInput(
    settings: Settings,
): GenerationInput {
    return {
        title: '',
        hadeeth: '',
        text: '',

        deliveryStyle: settings.deliveryStyle,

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

function StudioWorkspace({
    userId,
    settings,
    limit,
}: StudioWorkspaceProps) {
    const studio = useStudio(userId);

    const [settingsOpen, setSettingsOpen] =
        useState(false);

    const [input, setInput] = useState<GenerationInput>(
        () => initialInput(settings),
    );

    const status = studio.session?.status;

    const correcting = Boolean(studio.correction);

    const generating =
        studio.operation === 'generate' ||
        (
            studio.operation === 'retry' &&
            !correcting
        ) ||
        (
            !correcting &&
            (
                status === 'processing' ||
                status === 'generated'
            )
        );

    const reviewing =
        Boolean(studio.session?.hasFinalAudio) &&
        (
            status === 'reviewing' ||
            status === 'approved' ||
            (
                correcting &&
                status === 'processing'
            )
        ) &&
        !generating &&
        (!studio.uncertain || correcting);

    const editing =
        (!status || status === 'idle') &&
        !generating &&
        !studio.uncertain;

    const hasDraft = Boolean(input.title || input.hadeeth || input.text);

    const dirty =
        !studio.downloaded &&
        (
            hasDraft ||
            Boolean(studio.session)
        );

    const workflowBusy =
        generating ||
        studio.isPending ||
        studio.uncertain ||
        status === 'processing';

    const guard = useLeaveGuard({
        dirty,
        busy: workflowBusy,
    });

    function reset() {
        studio.discard(() => {
            setInput(initialInput(settings));

            window.scrollTo({ top: 0 });
        });
    }

    function restartWithDraft() {
        studio.discard(() => {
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
        const availableIds = new Set([
            ...settings.builtInTags.map((tag) => tag.id),
            ...settings.personalTags.map((tag) => tag.id),
        ]);

        studio.requestPreview({
            ...input,

            requiredTagIds: input.requiredTagIds.filter(
                (id) => availableIds.has(id),
            ),
        });
    }

    return (
        <div className="section-content">
            <header className="section-header">
                <span className="heading-label">
                    الاستوديو الصوتي
                </span>

                <h1 className="heading-section">
                    {reviewing
                        ? 'راجع تسجيلك الصوتي'
                        : 'أنشئ تسجيلك الصوتي'}
                </h1>
            </header>

            {editing && (
                <>
                    {!settings.onboarding
                        .readyForGeneration ? (
                        <section className="studio-panel">
                            <h2 className="heading-card">
                                أكمل إعداد حسابك
                            </h2>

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
                                <Button
                                    className="min-h-12"
                                    onClick={() =>
                                        setSettingsOpen(true)
                                    }
                                >
                                    مراجعة الإعدادات
                                </Button>
                            ) : (
                                <Button
                                    asChild
                                    className="min-h-12"
                                >
                                    <Link href="/setup">
                                        إكمال الإعداد
                                    </Link>
                                </Button>
                            )}
                        </section>
                    ) : (
                        <ScriptEditor
                            input={input}
                            settings={settings}
                            limit={limit}
                            pending={studio.isPending}
                            onChange={setInput}
                            onPreview={requestPreview}
                            onSettings={() =>
                                setSettingsOpen(true)
                            }
                        />
                    )}

                    {studio.error && !studio.preview && (
                        <p
                            role="alert"
                            className="settings-error"
                        >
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

            {!editing && !reviewing && (
                <GenerationProgress
                    key={studio.session?.failure?.id ?? 'run'}
                    studio={studio}
                    onSettings={() =>
                        setSettingsOpen(true)
                    }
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

            {studio.session &&
                !workflowBusy &&
                !studio.preview &&
                !studio.correction && (
                    <div className="studio-actions">
                        {status === 'failed' && (
                            <ConfirmAction
                                trigger={
                                    <Button variant="outline">
                                        بدء جلسة جديدة بالنص نفسه
                                    </Button>
                                }
                                title="بدء جلسة جديدة"
                                description="سيتم الاحتفاظ بالنص والتخلّي عن المقاطع المؤقتة. سيتطلب التوليد الجديد تأكيدًا آخر."
                                confirmLabel="الاحتفاظ بالنص والمتابعة"
                                onConfirm={restartWithDraft}
                            />
                        )}

                        <ConfirmAction
                            trigger={
                                <Button
                                    variant="outline"
                                    title="إنهاء الجلسة الحالية وبدء تسجيل جديد"
                                >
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

            <Sheet
                open={settingsOpen}
                onOpenChange={(open) => {
                    if (open) {
                        setSettingsOpen(true);
                        return;
                    }

                    guard.request(() => {
                        setSettingsOpen(false);
                    });
                }}
            >
                <SheetContent
                    dir="rtl"
                    side="right"
                    className="w-full overflow-y-auto p-4 sm:max-w-2xl sm:p-6"
                >
                    <SheetHeader>
                        <SheetTitle>
                            إعدادات التسجيل
                        </SheetTitle>

                        <SheetDescription>
                            يمكنك مراجعة الإعدادات دون فقدان
                            النص المكتوب. تغيير مفاتيح الخدمات
                            أثناء جلسة مؤكدة يتطلب بدء جلسة جديدة.
                        </SheetDescription>
                    </SheetHeader>

                    {settingsOpen && (
                        <AccountSettings
                            userId={userId}
                            settings={settings}
                        />
                    )}
                </SheetContent>
            </Sheet>

            <AlertDialog
                open={guard.open}
                onOpenChange={(open) => {
                    if (
                        !open &&
                        studio.operation !== 'discard'
                    ) {
                        guard.stay();
                    }
                }}
            >
                <AlertDialogContent dir="rtl">
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {guard.local
                                ? 'تغييرات غير محفوظة'
                                : 'مغادرة الاستوديو'}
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
                        <p
                            role="alert"
                            className="settings-error"
                        >
                            {studio.error}
                        </p>
                    )}

                    <AlertDialogFooter>
                        <AlertDialogCancel
                            className="min-h-11"
                            disabled={
                                studio.operation === 'discard'
                            }
                            title="إلغاء المغادرة"
                        >
                            البقاء
                        </AlertDialogCancel>

                        {!guard.saving &&
                            (guard.local || !workflowBusy) && (
                                <AlertDialogAction
                                    className="min-h-11"
                                    title="التخلّي عن التغييرات والمتابعة"
                                    onClick={(event) => {
                                        event.preventDefault();

                                        if (guard.local) {
                                            guard.leave();
                                            return;
                                        }

                                        studio.discard(
                                            guard.leave,
                                        );
                                    }}
                                >
                                    {guard.local
                                        ? 'إغلاق دون حفظ'
                                        : 'التخلّي والمغادرة'}
                                </AlertDialogAction>
                            )}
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
