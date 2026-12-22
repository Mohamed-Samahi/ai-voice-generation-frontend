'use client';


import Link from 'next/link';

import {
    LogOut,
    UserRound,
} from 'lucide-react';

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
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

import { useAuthSession } from '@/hooks/auth/use-auth-session';

import { useLogout } from '@/hooks/auth/use-logout';

import { useSettings } from '@/hooks/settings/use-settings';

import { useIsMutating } from '@tanstack/react-query';

import {
    AccountSettings,
} from '@/features/settings/account-settings';

import {
    settingsKeys,
} from '@/features/settings/settings.api';

import {
    DeleteAccount,
} from '@/features/settings/delete-account';

import {
    useLeaveGuard,
} from '@/hooks/use-leave-guard';

import {
    UnsavedChangesDialog,
} from '@/components/shared/unsaved-changes-dialog';

export default function SettingsPage() {
    const { data: session } = useAuthSession();

    const { data: settings } = useSettings();

    const logout = useLogout(session?.user.id ?? '');

    const guard = useLeaveGuard();

    const savingSettings = useIsMutating({
        mutationKey: settingsKeys.update(
            session?.user.id ?? '',
        ),
    });

    if (!session || !settings) {
        return null;
    }

    return (
        <section className="section-content">
            <header className="section-header">
                <span className="heading-label">
                    حسابي
                </span>

                <h1 className="heading-section">
                    الإعدادات
                </h1>

                <p className="body-text">
                    إدارة حسابك وتفضيلات التسجيل الصوتي.
                </p>
            </header>

            <div id="profile" className="app-panel shadow-surface flex flex-col gap-6 bg-white">
                <div className="flex min-w-0 items-center gap-4">
                    <div className="bg-primary-50 text-primary-700 flex size-14 shrink-0 items-center justify-center rounded-full">
                        <UserRound
                            aria-hidden="true"
                            className="size-6"
                        />
                    </div>

                    <div className="min-w-0">
                        <h2 className="heading-card wrap-break-word">
                            {session.user.name ?? 'حساب Google'}
                        </h2>

                        {session.user.email && (
                            <p
                                dir="ltr"
                                className="text-tertiary-950 break-all text-start text-sm"
                            >
                                {session.user.email}
                            </p>
                        )}
                    </div>
                </div>

                {!settings.onboarding.readyForGeneration && (
                    <Button
                        asChild
                        className="min-h-11 self-start"
                    >
                        <Link
                            href="/setup"
                            title="متابعة إعداد الحساب"
                        >
                            إكمال إعداد الحساب
                        </Link>
                    </Button>
                )}

                <div className="studio-actions">
                    {logout.error && <p className="settings-error" role="alert">تحقّق من اتصالك قبل محاولة تسجيل الخروج مجددًا.</p>}<AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button
                                variant="destructive"
                                className="min-h-11"
                                disabled={logout.isPending || savingSettings > 0}
                                title="تسجيل الخروج من هذا الحساب"
                            >
                                <LogOut aria-hidden="true" />

                                {logout.isPending
                                    ? 'جارٍ تسجيل الخروج...'
                                    : 'تسجيل الخروج'}
                            </Button>
                        </AlertDialogTrigger>

                        <AlertDialogContent dir="rtl">
                            <AlertDialogHeader><LogOut aria-hidden/>
                                <AlertDialogTitle>
                                    تسجيل الخروج
                                </AlertDialogTitle>

                                <AlertDialogDescription>
                                    هل تريد تسجيل الخروج من حسابك؟
                                    ستبقى إعداداتك وتسجيلاتك المحفوظة متاحة
                                    عند تسجيل الدخول مرة أخرى.
                                    ستفقد أي تغييرات لم تحفظها بعد.
                                </AlertDialogDescription>
                            </AlertDialogHeader>

                            <AlertDialogFooter>
                                <AlertDialogCancel>
                                    إلغاء
                                </AlertDialogCancel>

                                <AlertDialogAction
                                    onClick={() => logout.mutate()}
                                >
                                    تسجيل الخروج
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>

            <AccountSettings
                key={session.user.id}
                userId={session.user.id}
                settings={settings}
            />

            <DeleteAccount
                key={`delete-${session.user.id}`}
                userId={session.user.id}
                name={session.user.name}
                email={session.user.email}
                disabled={
                    logout.isPending ||
                    savingSettings > 0
                }
            />

            <UnsavedChangesDialog guard={guard} />
        </section>
    );
}