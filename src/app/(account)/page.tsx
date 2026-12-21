import {
    ProtectedPage,
} from '@/components/layout/protected-page';

import EntryClient from './entry-client';

export default function AccountPage() {
    return (
        <ProtectedPage>
            <EntryClient />
        </ProtectedPage>
    );
}