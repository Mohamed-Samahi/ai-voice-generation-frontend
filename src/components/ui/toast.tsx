'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { Toast as RadixToast } from 'radix-ui';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

const variants = {
    success: [CheckCircle2, '#10775D'],
    error: [CircleAlert, '#B42318'],
    info: [Info, '#175CD3'],
} as const;
type Options = { id?: string; description?: string };
type Notice = Options & { id: string; title: string; type: keyof typeof variants; isOpen: boolean };
const listeners = new Set<(notice: Notice) => void>();
let sequence = 0;
function notify(type: Notice['type']) {
    return (title: string, options: Options = {}) => {
        const notice = {
            ...options,
            title,
            type,
            id: options.id ?? String(++sequence),
            isOpen: true,
        };
        listeners.forEach((listener) => listener(notice));
    };
}
export const toast = { success: notify('success'), error: notify('error'), info: notify('info') };
export function ToastProvider({
    children,
    locale = 'ar',
}: {
    children: ReactNode;
    locale?: string;
}) {
    const [toasts, setToasts] = useState<Notice[]>([]);
    useEffect(() => {
        const receive = (n: Notice) =>
            setToasts((old) => [...old.filter((t) => t.id !== n.id), n].slice(-3));
        listeners.add(receive);
        return () => {
            listeners.delete(receive);
        };
    }, []);
    function dismiss(id: string) {
        setToasts((old) => old.map((t) => (t.id === id ? { ...t, isOpen: false } : t)));
    }
    const arabic = locale.startsWith('ar');
    return (
        <RadixToast.Provider
            label={arabic ? 'الإشعارات' : 'Notifications'}
            duration={6000}
            swipeDirection={arabic ? 'left' : 'right'}
        >
            {children}
            {toasts.map((t) => {
                const [Icon, accent] = variants[t.type];
                return (
                    <RadixToast.Root
                        key={t.id}
                        open={t.isOpen}
                        onOpenChange={(open) => {
                            if (!open) dismiss(t.id);
                        }}
                        className="flex w-full overflow-hidden rounded-lg bg-white shadow-[0_32px_64px_-12px_#10182824] duration-300 ease-in-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-2 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-2 data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:animate-out data-[swipe=end]:fade-out-0 data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x) data-[swipe=move]:transition-none"
                    >
                        <span
                            aria-hidden
                            className="w-2 shrink-0 self-stretch"
                            style={{ backgroundColor: accent }}
                        />
                        <div className="flex min-w-0 flex-1 items-start gap-3 py-4 pe-6 ps-4">
                            <span
                                className="grid size-14 shrink-0 place-items-center rounded-full"
                                style={{ backgroundColor: accent + '10', color: accent }}
                            >
                                <Icon aria-hidden className="size-8" />
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                                <RadixToast.Title className="text-base font-semibold wrap-break-word text-[#1F2A37]">
                                    {t.title}
                                </RadixToast.Title>
                                {t.description && (
                                    <RadixToast.Description className="text-sm font-normal wrap-break-word text-[#384250]">
                                        {t.description}
                                    </RadixToast.Description>
                                )}
                            </div>
                            <RadixToast.Close
                                aria-label={arabic ? 'إغلاق' : 'Close'}
                                className="flex size-8 shrink-0 cursor-pointer items-center justify-center text-[#1F2A37]"
                            >
                                <X size={20} />
                            </RadixToast.Close>
                        </div>
                    </RadixToast.Root>
                );
            })}
            <RadixToast.Viewport className="pointer-events-auto fixed inset-e-7.5 top-29 z-60 flex w-[min(calc(100vw-60px),484px)] flex-col gap-6.5 outline-none" />
        </RadixToast.Provider>
    );
}
