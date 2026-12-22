'use client';
import {FileWarning} from 'lucide-react';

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

import type {
    LeaveGuard,
} from '@/hooks/use-leave-guard';

interface UnsavedChangesDialogProps {
    guard: LeaveGuard;
}

export function UnsavedChangesDialog({
    guard,
}: UnsavedChangesDialogProps) {
    return (
        <AlertDialog
            open={guard.open}
            onOpenChange={(open) => {
                if (!open) {
                    guard.stay();
                }
            }}
        >
            <AlertDialogContent dir="rtl">
                <AlertDialogHeader><FileWarning aria-hidden/>
                    <AlertDialogTitle>
                        {guard.saving
                            ? 'جارٍ حفظ التغييرات'
                            : 'لديك تغييرات غير محفوظة'}
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        {guard.saving
                            ? 'انتظر حتى يكتمل حفظ الإعدادات قبل المغادرة.'
                            : 'ستفقد التغييرات التي لم تحفظها بعد. هل تريد المتابعة؟'}
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel
                        className="min-h-11"
                        title="العودة إلى الإعدادات"
                    >
                        البقاء
                    </AlertDialogCancel>

                    {!guard.saving && (
                        <AlertDialogAction
                            className="min-h-11"
                            title="المغادرة دون حفظ التغييرات"
                            onClick={(event) => {
                                event.preventDefault();

                                guard.leave();
                            }}
                        >
                            المغادرة دون حفظ
                        </AlertDialogAction>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}