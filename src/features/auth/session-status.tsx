'use client';

import { Badge } from '@/components/ui/badge';

import { useAuthSession } from '@/hooks/auth/use-auth-session';

import {
    ApiError,
    getErrorMessage,
} from '@/lib/api/api-error';

export function SessionStatus() {
    const { data, isPending, error } = useAuthSession();

    if (isPending) {
        return <Badge variant="outline">جارٍ التحقق...</Badge>;
    }

    if (error && data === undefined) {
        return (
            <p role="alert" className="text-destructive">
                {getErrorMessage(error)}
            </p>
        );
    }

    if (error instanceof ApiError && error.status === 401) {
        return <Badge variant="secondary">غير مسجل الدخول</Badge>;
    }

    return (
        <Badge variant={data ? 'default' : 'secondary'}>
            {data
                ? `مرحبًا ${data.user.name ?? ''}`.trim()
                : 'غير مسجل الدخول'}
        </Badge>
    );
}