const ADMIN_API_URL = import.meta.env.PUBLIC_API_URL;

export class AdminApiError extends Error {
    status?: number;
    constructor(message: string, status?: number) {
        super(message);
        this.name = 'AdminApiError';
        this.status = status;
    }
}

export const isAuthError = (e: unknown): boolean =>
    e instanceof AdminApiError &&
    (e.message === 'authentication required' || e.status === 401);

export const isForbidden = (e: unknown): boolean =>
    e instanceof AdminApiError && e.message === 'forbidden';

export async function adminGraphQL<T>(
    query: string,
    variables: Record<string, unknown> = {},
    signal?: AbortSignal
): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`${ADMIN_API_URL}/graphql/`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            credentials: 'include',
            body: JSON.stringify({ query, variables }),
            signal,
        });
    } catch (e) {
        if (signal?.aborted) throw e;
        throw new AdminApiError('Network error. Please try again.');
    }

    let body: unknown = null;
    const isRecord = (value: unknown): value is Record<string, unknown> =>
        typeof value === 'object' && value !== null && !Array.isArray(value);

    try {
        body = await response.json();
    } catch {
        /* non-JSON error page */
    }

    const payload = isRecord(body) ? body : {};

    const errors = Array.isArray(payload.errors) ? payload.errors : [];

    if (errors.length > 0) {
        const firstError = errors[0];
        const message =
            isRecord(firstError) && typeof firstError.message === 'string'
                ? firstError.message
                : 'GraphQL request failed.';

        throw new AdminApiError(message, response.status);
    }

    if (!response.ok) {
        const detail =
            typeof payload.detail === 'string'
                ? payload.detail
                : `Request failed (${response.status})`;

        throw new AdminApiError(detail, response.status);
    }

    return payload.data as T;
}
