'use client';

import Link from 'next/link';

import { usePathname } from 'next/navigation';

import {
    AudioLines,
    History,
    Settings,
} from 'lucide-react';

import { cn } from '@/lib/utils';

const navigationItems = [
    {
        href: '/studio',

        label: 'الاستوديو',

        title: 'إنشاء تسجيل صوتي جديد',

        icon: AudioLines,
    },

    {
        href: '/recordings',

        label: 'التسجيلات',

        title: 'الاستماع إلى التسجيلات السابقة وتنزيلها',

        icon: History,
    },

    {
        href: '/settings',

        label: 'الإعدادات',

        title: 'إدارة الحساب وإعدادات الصوت',

        icon: Settings,
    },
] as const;

export function AppNavigation() {
    const pathname = usePathname();

    return (
        <nav
            aria-label="التنقل الرئيسي"
            className="app-navigation"
        >
            <ul className="flex items-center justify-evenly gap-2 lg:flex-col lg:gap-4">
                {navigationItems.map((item) => {
                    const Icon = item.icon;

                    const active =
                        pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                    return (
                        <li
                            key={item.href}
                            className="flex-1 lg:w-full lg:flex-none"
                        >
                            <Link
                                href={item.href}
                                title={item.title}
                                prefetch={false}
                                aria-current={
                                    active ? 'page' : undefined
                                }
                                className={cn(
                                    'flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2',
                                    'text-xs font-semibold transition-colors',
                                    'focus-visible:ring-primary-600 focus-visible:ring-2 focus-visible:outline-none',
                                    'motion-reduce:transition-none',

                                    active
                                        ? 'bg-primary-50 text-primary-700'
                                        : 'text-tertiary-950 hover:bg-tertiary-50',
                                )}
                            >
                                <Icon
                                    aria-hidden="true"
                                    className="size-5"
                                    strokeWidth={active ? 2.25 : 1.75}
                                />

                                <span>{item.label}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}