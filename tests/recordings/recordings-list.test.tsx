import {
    afterEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import {
    render,
    screen,
    waitFor,
} from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import {
    QueryClientProvider,
} from '@tanstack/react-query';

import {
    createQueryClient,
} from '@/lib/query/query-client';

import {
    recordingKeys,
} from '@/features/recordings/recordings.api';

import {
    RecordingsList,
} from '@/features/recordings/recordings-list';

const recording = {
    id: '6bf46e34-a56b-49e2-a7e4-650a742598ac',

    title: 'فضل الصدقة',

    createdAt: '2026-01-01T00:00:00.000Z',
};

function setup(
    items = [recording],
    nextCursor: string | null = null,
) {
    const queryClient = createQueryClient();

    queryClient.setQueryData(
        recordingKeys.list('user-1', ''),
        {
            pages: [
                {
                    items,
                    nextCursor,
                },
            ],

            pageParams: [null],
        },
    );

    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    render(
        <QueryClientProvider client={queryClient}>
            <RecordingsList userId="user-1" />
        </QueryClientProvider>,
    );

    return {
        fetchMock,
        user: userEvent.setup(),
    };
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('Recording history interface', () => {
    it('uses the hydrated page without duplicate requests', () => {
        const { fetchMock } = setup();

        expect(
            screen.getByText('فضل الصدقة'),
        ).toBeInTheDocument();

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('shows the empty history state', () => {
        setup([]);

        expect(
            screen.getByText('لا توجد تسجيلات بعد'),
        ).toBeInTheDocument();

        expect(
            screen.getByRole('link', {
                name: 'إنشاء تسجيل',
            }),
        ).toHaveAttribute('href', '/studio');
    });

    it('resets pagination when searching', async () => {
        const { fetchMock, user } = setup(
            [recording],
            'old-cursor',
        );

        fetchMock.mockResolvedValueOnce(
            Response.json({
                items: [],
                nextCursor: null,
            }),
        );

        await user.type(
            screen.getByRole('textbox'),
            'الصلاة',
        );

        await user.click(
            screen.getByRole('button', {
                name: 'بحث',
            }),
        );

        expect(
            await screen.findByText('لا توجد نتائج مطابقة'),
        ).toBeInTheDocument();

        const url = new URL(
            fetchMock.mock.calls[0][0],
            'http://localhost',
        );

        expect(url.searchParams.get('search')).toBe(
            'الصلاة',
        );

        expect(url.searchParams.has('cursor')).toBe(false);
    });

    it('keeps previous recordings while loading more', async () => {
        const { fetchMock, user } = setup(
            [recording],
            'page-2',
        );

        fetchMock.mockResolvedValueOnce(
            Response.json({
                items: [
                    {
                        ...recording,

                        id: '933a92c6-5529-4490-804b-dc14e06c02d1',

                        title: 'بر الوالدين',
                    },
                ],

                nextCursor: null,
            }),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'عرض المزيد',
            }),
        );

        expect(
            await screen.findByText('بر الوالدين'),
        ).toBeInTheDocument();

        expect(
            screen.getByText('فضل الصدقة'),
        ).toBeInTheDocument();
    });

    it('does not remove a recording after cancellation', async () => {
        const { fetchMock, user } = setup();

        await user.click(
            screen.getByRole('button', {
                name: 'إزالة فضل الصدقة من السجل',
            }),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'إلغاء',
            }),
        );

        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('removes a recording only after confirmation', async () => {
        const { fetchMock, user } = setup();

        fetchMock
            .mockResolvedValueOnce(
                new Response(null, {
                    status: 204,
                }),
            )
            .mockResolvedValueOnce(
                Response.json({
                    items: [],
                    nextCursor: null,
                }),
            );

        await user.click(
            screen.getByRole('button', {
                name: 'إزالة فضل الصدقة من السجل',
            }),
        );

        await user.click(
            screen.getByRole('button', {
                name: 'إزالة من السجل',
            }),
        );

        await waitFor(() => {
            expect(
                screen.queryByText('فضل الصدقة'),
            ).not.toBeInTheDocument();
        });

        expect(fetchMock.mock.calls[0][1].method).toBe(
            'DELETE',
        );
    });
});