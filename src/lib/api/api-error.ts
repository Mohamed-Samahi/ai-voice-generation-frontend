import {
    apiErrorSchema,
    type ApiErrorResponse,
} from './api-error.schema';

const fallbackMessage =
    'تعذّر إتمام الطلب. يرجى المحاولة مرة أخرى.';

export class ApiError extends Error {
    readonly status: number;

    readonly code: string;

    readonly errors?: unknown;

    readonly failure?: unknown;

    readonly retryAfter?: number;

    constructor(
        status: number,
        response: ApiErrorResponse,
        retryAfter?: number,
    ) {
        super(response.message);

        this.name = 'ApiError';

        this.status = status;

        this.code = response.code;

        this.errors = response.errors;

        this.failure = response.failure;

        this.retryAfter = retryAfter;
    }

    static async fromResponse(
        response: Response,
    ): Promise<ApiError> {
        const body: unknown = await response
            .json()
            .catch(() => null);

        const result = apiErrorSchema.safeParse(body);

        const header = response.headers.get('Retry-After');

        const retryAfter =
            header !== null && /^\d+$/.test(header)
                ? Number(header)
                : undefined;

        if (result.success) {
            return new ApiError(
                response.status,
                result.data,
                retryAfter,
            );
        }

        return new ApiError(
            response.status,
            {
                code: 'INVALID_RESPONSE',
                message: fallbackMessage,
            },
            retryAfter,
        );
    }
}

export function getErrorMessage(error: unknown): string {
    return error instanceof ApiError
        ? error.message
        : fallbackMessage;
}