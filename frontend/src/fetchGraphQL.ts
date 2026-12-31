import type { GraphQLResponse, Variables } from 'relay-runtime';

const API_URL = import.meta.env.PUBLIC_API_URL;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

async function fetchGraphQL(
    text: string,
    variables: Variables
): Promise<GraphQLResponse> {
    const response = await fetch(`${API_URL}/graphql/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ query: text, variables }),
    });

    let result: unknown = null;

    try {
        result = await response.json();
    } catch {
        throw new Error(`Request failed (${response.status})`);
    }

    const payload = isRecord(result) ? result : {};

    if (!payload.data && !payload.errors) {
        const detail =
            typeof payload.detail === 'string'
                ? payload.detail
                : `Request failed (${response.status})`;

        throw new Error(detail);
    }

    return payload as GraphQLResponse;
}

export default fetchGraphQL;
