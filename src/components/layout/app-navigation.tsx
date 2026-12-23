'use client';
import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import { UserRound, LogOut } from 'lucide-react';
import { useAuthSession } from '@/hooks/auth/use-auth-session';
import { useLogout } from '@/hooks/auth/use-logout';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';

import Link from 'next/link';

import { usePathname } from 'next/navigation';

import { AudioLines, History, Settings } from 'lucide-react';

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

const railQuery = '(min-width: 64rem)';
function subscribeLayout(changed: () => void) {
    if (!window.matchMedia) return () => { };
    const query = window.matchMedia(railQuery);
    query.addEventListener('change', changed);
    return () => query.removeEventListener('change', changed);
}
function AccountMenu() {
    const desktop = useSyncExternalStore(
        subscribeLayout,
        () => window.matchMedia?.(railQuery).matches ?? false,
        () => false,
    );
    const { data } = useAuthSession();
    const [open, setOpen] = useState(false);
    const user = data?.user;
    const logout = useLogout(user?.id ?? '');
    const initials = (user?.name || user?.email || 'ح')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger className="nav-item" title="فتح قائمة الحساب">
                <UserRound aria-hidden />
                <span>حسابي</span>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                side={desktop ? 'bottom' : 'top'}
                sideOffset={12}
                dir="rtl"
                className="w-[min(20rem,90vw)] space-y-3 bg-white p-4"
            >
                <div className="flex items-center gap-3">
                    <Avatar className="size-12">
                        <AvatarImage src={user?.picture ?? undefined} alt="" />
                        <AvatarFallback>{initials}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                        <strong>{user?.name || 'حسابي'}</strong>
                        <p className="truncate text-sm text-muted-foreground">
                            <bdi>{user?.email}</bdi>
                        </p>
                    </div>
                </div>
                <Link
                    className="block mb-0 w-full rounded-md bg-pine p-3 text-center font-medium text-white hover:bg-primary-700 active:bg-primary-950"
                    href="/settings#profile"
                    onClick={() => setOpen(false)}
                >
                    إعدادات الحساب
                </Link>
                {logout.error && (
                    <p className="settings-error" role="alert">
                        تحقّق من اتصالك قبل محاولة تسجيل الخروج مجددًا.
                    </p>
                )}
                <div className="profile-logout">
                    <Button
                        variant="destructive"
                        disabled={!user || logout.isPending}
                        onClick={() => logout.mutate()}
                    >
                        <LogOut />
                        تسجيل الخروج
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
export function AppNavigation() {
    const path = usePathname();
    const active = navigationItems.findIndex(
        (i) => path === i.href || path.startsWith(i.href + '/'),
    );
    return (
        <nav aria-label="التنقل الرئيسي" className="app-navigation">
            <div className="nav-track" style={{ '--active': active } as CSSProperties}>
                {active >= 0 && <span className="nav-marker" aria-hidden />}
                {navigationItems.map(({ href, label, title, icon: Icon }, i) => (
                    <Link
                        key={href}
                        href={href}
                        title={title}
                        aria-current={i === active ? 'page' : undefined}
                        className="nav-item"
                    >
                        <Icon aria-hidden />
                        <span>{label}</span>
                    </Link>
                ))}
                <AccountMenu />
            </div>
        </nav>
    );
}
