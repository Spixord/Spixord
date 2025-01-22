import { GraphQLResponse, Variables } from 'relay-runtime';

async function fetchGraphQL(
    text: string,
    variables: Variables
): Promise<GraphQLResponse> {
    const token = localStorage.getItem('token');

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `${token}` }),
    };

    try {
        const response = await fetch(
            `${import.meta.env.VITE_REACT_APP_API_URL}/graphql/`,
            {
                method: 'POST',
                headers,
                credentials: 'include',
                body: JSON.stringify({
                    query: text,
                    variables,
                }),
            }
        );

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (result.errors) {
            console.error('GraphQL errors:', result.errors);
        }

        return result as GraphQLResponse;
    } catch (error) {
        console.error('Error fetching GraphQL:', error);
        throw error;
    }
}

export default fetchGraphQL;
