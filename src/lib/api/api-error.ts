import {
    apiErrorSchema,
    type ApiErrorResponse,
} from './api-error.schema';

export class ApiError extends Error {
    readonly status: number;

    readonly code: string;

    readonly errors?: unknown;

    readonly failure?: unknown;

    constructor(status: number, response: ApiErrorResponse) {
        super(response.message);

        this.name = 'ApiError';

        this.status = status;

        this.code = response.code;

        this.errors = response.errors;

        this.failure = response.failure;
    }

    static async fromResponse(response: Response): Promise<ApiError> {
        const body: unknown = await response.json().catch(() => null);

        const result = apiErrorSchema.safeParse(body);

        if (result.success) {
            return new ApiError(response.status, result.data);
        }

        return new ApiError(response.status, {
            code: 'INVALID_RESPONSE',

            message: 'تعذّر إتمام الطلب. يرجى المحاولة مرة أخرى.',
        });
    }
}

export function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) {
        return error.message;
    }

    return 'تعذّر إتمام الطلب. يرجى المحاولة مرة أخرى.';
}