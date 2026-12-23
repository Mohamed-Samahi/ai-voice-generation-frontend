'use client';

import { useState } from 'react';

import {
    useInfiniteQuery,
    useMutation,
    useQueryClient,
    type InfiniteData,
} from '@tanstack/react-query';

import { toast } from '@/components/ui/toast';

import {
    recordingKeys,
    recordingsOptions,
    removeRecording,
} from '@/features/recordings/recordings.api';

import type {
    RecordingsPage,
} from '@/features/recordings/recordings.schema';

import { getErrorMessage } from '@/lib/api/api-error';

export function useRecordings(userId: string) {
    const queryClient = useQueryClient();

    const [input, setInput] = useState('');

    const [search, setSearch] = useState('');

    const query = useInfiniteQuery(
        recordingsOptions(userId, search),
    );

    const removal = useMutation({
        mutationKey: [
            ...recordingKeys.owner(userId),
            'remove',
        ],

        mutationFn: (recordingId: string) =>
            removeRecording(userId, recordingId),

        retry: false,

        networkMode: 'always',

        gcTime: 0,

        onSuccess: async (_, recordingId) => {
            const filters = {
                queryKey: recordingKeys.owner(userId),
            };

            await queryClient.cancelQueries(filters);

            queryClient.setQueriesData<
                InfiniteData<RecordingsPage>
            >(
                filters,

                (previous) => {
                    if (!previous) {
                        return previous;
                    }

                    return {
                        ...previous,

                        pages: previous.pages.map(
                            (page) => ({
                                ...page,

                                items: page.items.filter(
                                    (item) =>
                                        item.id !== recordingId,
                                ),
                            }),
                        ),
                    };
                },
            );

            toast.success('تمت إزالة التسجيل',{description:'لم يعد التسجيل يظهر في سجلّك.'});

            await queryClient.invalidateQueries(filters);
        },

        onError: () => {
            toast.error('تعذّر حذف التسجيل',{description:'راجع تفاصيل الخطأ في السجل قبل إعادة المحاولة.'});
        },
    });

    function submitSearch() {
        setSearch(input.trim());
    }

    function clearSearch() {
        setInput('');

        setSearch('');
    }

    const recordings =
        query.data?.pages.flatMap(
            (page) => page.items,
        ) ?? [];

    return {
        input,
        setInput,

        search,
        submitSearch,
        clearSearch,

        recordings,

        isLoading: query.isPending,

        isFetching: query.isFetching,

        error: query.error,removalError:removal.error?getErrorMessage(removal.error):null,

        hasNextPage: query.hasNextPage,

        isFetchingNextPage:
            query.isFetchingNextPage,

        loadMore: () => {
            if (
                query.hasNextPage &&
                !query.isFetching
            ) {
                void query.fetchNextPage();
            }
        },

        retry: () => {
            void query.refetch();
        },

        remove: removal.mutate,

        removingId: removal.isPending
            ? removal.variables
            : undefined,
    };
}