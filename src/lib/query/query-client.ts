import {
    QueryCache,
    QueryClient,
} from '@tanstack/react-query';

import { toast } from '@/components/ui/toast';

import { getErrorMessage } from '@/lib/api/api-error';

export function createQueryClient() {
    return new QueryClient({
        queryCache: new QueryCache({
            onError: (error, query) => {
                if (typeof window === 'undefined') {
                    return;
                }

                // Initial loading errors are handled
                // by the corresponding page or component.
                if (query.state.data === undefined) {
                toast.error('تعذّر تحميل البيانات', {id:query.queryHash, description:'تحقّق من اتصالك وأعد المحاولة.'});
                    return;
                }

                // Background refresh failures are displayed
                // once per query, regardless of subscriber count.
                toast.error('تعذّر تحديث البيانات', {description:getErrorMessage(error),
                    id: query.queryHash,
                });
            },
        }),

        defaultOptions: {
            queries: {
                staleTime: 60 * 1000,

                gcTime:
                    typeof window === 'undefined'
                        ? Infinity
                        : 5 * 60 * 1000,

                retry: false,

                refetchOnWindowFocus: false,

                refetchOnReconnect: false,
            },

            mutations: {
                retry: false,
            },
        },
    });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
    if (typeof window === 'undefined') {
        return createQueryClient();
    }

    browserQueryClient ??= createQueryClient();

    return browserQueryClient;
}
