import type { Metadata } from 'next';

import { Studio } from '@/features/studio/studio';

import {
    ProtectedPage,
} from '@/components/layout/protected-page';

export const metadata: Metadata = {
    title: 'الاستوديو الصوتي',
    description: 'إنشاء التسجيلات الصوتية العربية ومراجعتها.',
};

export default function StudioPage() {
    const limit = Number(
        process.env.MAX_SCRIPT_LENGTH ?? 10_000,
    );

    if (
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 50_000
    ) {
        throw new Error(
            'Invalid MAX_SCRIPT_LENGTH configuration.',
        );
    }

    return (
        <ProtectedPage>
            <Studio limit={limit} />
        </ProtectedPage>
    );
}