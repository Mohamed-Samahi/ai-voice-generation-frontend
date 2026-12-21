import type { Metadata } from 'next';

import {
    ProtectedPage,
} from '@/components/layout/protected-page';

import SetupClient from './setup-client';

export const metadata: Metadata = {
    title: 'إعداد الحساب',
    description: 'إعداد خدمات توليد الصوت واختيار الصوت.',
};

export default function SetupPage() {
    return (
        <ProtectedPage>
            <SetupClient />
        </ProtectedPage>
    );
}