'use client';
import {UserRoundMinus} from 'lucide-react';

import { useState } from 'react';

import {
    AlertTriangle,
    LoaderCircle,
    Trash2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { Checkbox } from '@/components/ui/checkbox';

import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

import {
    useDeleteAccount,
} from '@/hooks/settings/use-delete-account';

import { getErrorMessage } from '@/lib/api/api-error';

import Link from 'next/link';

interface DeleteAccountProps {
    userId: string;

    email: string | null;

    name: string | null;

    disabled?: boolean;
}

export function DeleteAccount({
    userId,
    email,
    name,
    disabled = false,
}: DeleteAccountProps) {
    const deletion = useDeleteAccount(userId);

    const [open, setOpen] = useState(false);

    const [confirmed, setConfirmed] = useState(false);

    function handleOpenChange(next: boolean) {
        if (deletion.isPending) {
            return;
        }

        setOpen(next);

        setConfirmed(false);

        deletion.reset();
    }

    return (
        <section
            className="app-panel border-destructive/25 flex flex-col items-start gap-4 border bg-white"
            aria-labelledby="delete-account-heading"
        >
            <div className="flex items-center gap-3">
                <AlertTriangle
                    aria-hidden="true"
                    className="text-destructive size-5"
                />

                <h2
                    id="delete-account-heading"
                    className="heading-card"
                >
                    حذف الحساب
                </h2>
            </div>

            <p className="body-text">
                سيؤدي حذف حسابك إلى إزالة بياناتك المحفوظة
                في التطبيق نهائيًا. لا يمكن التراجع عن هذا الإجراء.
            </p>

            <AlertDialog
                open={open}
                onOpenChange={handleOpenChange}
            >
                <AlertDialogTrigger asChild>
                    <Button
                        variant="destructive"
                        className="min-h-11"
                        disabled={disabled || deletion.isPending}
                        title="حذف الحساب وبيانات التطبيق نهائيًا"
                    >
                        <Trash2 aria-hidden="true" />

                        حذف الحساب
                    </Button>
                </AlertDialogTrigger>

                <AlertDialogContent
                    dir="rtl"
                    className="max-h-[90dvh] overflow-y-auto"
                >
                    <AlertDialogHeader><UserRoundMinus aria-hidden/>
                        <AlertDialogTitle>
                            حذف الحساب نهائيًا؟
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            تأكد من هوية الحساب قبل المتابعة.
                            يتطلب الحذف تسجيل دخول خلال آخر خمس دقائق.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <div className="flex min-w-0 flex-col gap-4">
                        <div className="bg-muted rounded-xl p-4">
                            <p className="font-semibold">
                                {name ?? 'حساب Google'}
                            </p>

                            {email && (
                                <p
                                    dir="ltr"
                                    className="break-all text-start text-sm"
                                >
                                    {email}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-2 text-sm leading-7">
                            <p className="font-semibold">
                                سيتم حذف البيانات التالية نهائيًا
                            </p>

                            <ul className="list-inside list-disc">
                                <li>الملف الشخصي وإعدادات الحساب.</li>

                                <li>مفاتيح Gemini وElevenLabs المحفوظة.</li>

                                <li>الوسوم الشخصية وتفضيلات الإلقاء.</li>

                                <li>قواعد النطق السياقية.</li>

                                <li>سجل التسجيلات المحفوظة.</li>
                            </ul>

                            <p className="app-note"><AlertTriangle aria-hidden/>لن يتم حذف حساباتك أو ملفاتك أو
                                قواميسك المحفوظة لدى الخدمات الخارجية.
                            </p>

                            <p>
                                سيتم تسجيل خروجك من جميع الأجهزة.
                            </p>
                        </div>

                        {!deletion.reauthenticationRequired && (
                            <label
                                htmlFor="delete-account-consent"
                                className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-7"
                            >
                                <Checkbox
                                    id="delete-account-consent"
                                    className="mt-1 size-5"
                                    checked={confirmed}
                                    disabled={deletion.isPending}
                                    onCheckedChange={(value) =>
                                        setConfirmed(value === true)
                                    }
                                />

                                <span>
                                    أؤكد أن هذا حسابي وأوافق على
                                    حذف بياناتي نهائيًا.
                                </span>
                            </label>
                        )}

                        {deletion.error && (
                            <p
                                role="alert"
                                className="text-destructive text-sm leading-7"
                            >
                                {getErrorMessage(deletion.error)}
                            </p>
                        )}
                    </div>

                    <AlertDialogFooter>
                        <AlertDialogCancel
                            disabled={deletion.isPending}
                            className="min-h-11"
                        >
                            إلغاء
                        </AlertDialogCancel>

                        {deletion.reauthenticationRequired ? (
                            <Button
                                asChild
                                className="min-h-11"
                            >
                                <Link
                                    href="/sign-in"
                                    replace
                                    prefetch={false}
                                    title="تسجيل الدخول مجددًا باستخدام Google"
                                >
                                    تسجيل الدخول مجددًا
                                </Link>
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                variant="destructive"
                                className="min-h-11"
                                disabled={
                                    !confirmed ||
                                    deletion.isPending ||
                                    disabled
                                }
                                aria-busy={deletion.isPending}
                                title="تأكيد حذف الحساب نهائيًا"
                                onClick={() => {
                                    if (
                                        !confirmed ||
                                        deletion.isPending ||
                                        disabled
                                    ) {
                                        return;
                                    }

                                    deletion.remove();
                                }}
                            >
                                {deletion.isPending && (
                                    <LoaderCircle
                                        aria-hidden="true"
                                        className="animate-spin motion-reduce:animate-none"
                                    />
                                )}

                                {deletion.isPending
                                    ? 'جارٍ حذف الحساب...'
                                    : 'حذف الحساب نهائيًا'}
                            </Button>
                        )}
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}