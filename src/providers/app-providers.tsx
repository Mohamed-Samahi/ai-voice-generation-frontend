'use client';

import type { ReactNode } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { DirectionProvider } from '@/components/ui/direction';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ToastProvider } from '@/components/ui/toast';

import { getQueryClient } from '@/lib/query/query-client';

import { NavigationGuardProvider } from 'nextjs-nav-guard';

interface AppProvidersProps {
    children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
    const queryClient = getQueryClient();

    return (
        <QueryClientProvider client={queryClient}>
            <DirectionProvider dir="rtl">
                <TooltipProvider>
                    <ToastProvider>
                        <NavigationGuardProvider>{children}</NavigationGuardProvider>
                    </ToastProvider>
                </TooltipProvider>
            </DirectionProvider>

            {process.env.NODE_ENV === 'development' && <ReactQueryDevtools initialIsOpen={false} />}
        </QueryClientProvider>
    );
}
