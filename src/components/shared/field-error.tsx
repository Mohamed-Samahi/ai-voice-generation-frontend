import { ApiError } from '@/lib/api/api-error';

export function fieldMessage(error: unknown, field: string): string | undefined {
    if (!(error instanceof ApiError) || !Array.isArray(error.errors)) return;
    for (const issue of error.errors) {
        if (typeof issue?.field !== 'string' || typeof issue.message !== 'string') continue;
        const path = issue.field.replace(/^(body|query)\./, '');
        if (path === field) return issue.message;
    }
}

export function fieldProps(id: string, message?: string, hint?: string) {
    return {
        'aria-invalid': Boolean(message),
        'aria-describedby': [hint, message && id + '-error'].filter(Boolean).join(' ') || undefined,
    };
}

export function FieldError({ id, message }: { id: string; message?: string }) {
    if (!message) return null;
    return (
        <p id={id + '-error'} className="settings-error" role="alert">
            {message}
        </p>
    );
}
