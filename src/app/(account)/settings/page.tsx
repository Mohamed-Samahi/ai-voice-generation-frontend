import type { Metadata } from 'next';

import {
    ProtectedPage,
} from '@/components/layout/protected-page';

import SettingsClient from './settings-client';

export const metadata: Metadata = {
    title: 'الإعدادات',
    description: 'إدارة حسابك وتفضيلات التسجيل الصوتي.',
};

export default function SettingsPage() {
    return (
        <ProtectedPage>
            <SettingsClient />
        </ProtectedPage>
    );
}