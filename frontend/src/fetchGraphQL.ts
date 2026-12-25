import { GraphQLResponse, Variables } from 'relay-runtime';

const API_URL = import.meta.env.PUBLIC_API_URL;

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

    let result: any = null;
    try {
        result = await response.json();
    } catch {
        throw new Error(`Request failed (${response.status})`);
    }

    if (!result?.data && !result?.errors) {
        throw new Error(
            result?.detail ?? `Request failed (${response.status})`
        );
    }
    return result as GraphQLResponse;
}

export default fetchGraphQL;
