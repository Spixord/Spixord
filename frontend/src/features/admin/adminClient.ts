const ADMIN_API_URL = import.meta.env.PUBLIC_ADMIN_API_URL;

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

    let body: any = null;
    try {
        body = await response.json();
    } catch {
        /* non-JSON error page */
    }

    if (body?.errors?.length) {
        throw new AdminApiError(body.errors[0].message, response.status);
    }
    if (!response.ok) {
        throw new AdminApiError(
            body?.detail ?? `Request failed (${response.status})`,
            response.status
        );
    }
    return body.data as T;
}
