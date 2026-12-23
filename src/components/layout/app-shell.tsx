'use client';

import { AudioLines, BookOpen } from 'lucide-react';
import type { ReactNode } from 'react';

import { usePathname } from 'next/navigation';

import { AppNavigation } from './app-navigation';

import { useAuthLifecycle } from '@/hooks/auth/use-auth-lifecycle';

interface AppShellProps {
    children: ReactNode;

    expiresAt: string;
}

export function AppShell({ children, expiresAt }: AppShellProps) {
    const pathname = usePathname();

    useAuthLifecycle(expiresAt);

    const standalone = pathname === '/' || pathname === '/setup';

    if (standalone) {
        return children;
    }

    return (
        <div className="page-surface min-h-dvh">
            <a
                href="#main-content"
                className="focus:bg-white focus:text-primary-700 sr-only focus:not-sr-only focus:fixed focus:top-4 focus:z-50 focus:rounded-xl focus:p-4"
            >
                الانتقال إلى المحتوى الرئيسي
            </a>

            <header className="brand-header">
                <div className="app-container flex items-center justify-between py-3">
                    <span className="flex items-center gap-2 text-lg font-bold">
                        <span className="grid size-10 place-items-center rounded-xl bg-pine text-white">
                            <AudioLines aria-hidden />
                        </span>
                        صوت الحديث
                    </span>
                    <BookOpen className="size-6 text-bronze" aria-hidden />
                </div>
            </header>
            <div className="app-container flex min-h-[calc(100dvh-4rem)] gap-6 py-6 lg:gap-10 lg:py-10">
                <AppNavigation />

                <main id="main-content" className="app-workspace w-full">
                    {children}
                </main>
            </div>
        </div>
    );
}
