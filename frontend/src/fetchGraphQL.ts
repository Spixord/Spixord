import { GraphQLResponse, Variables } from 'relay-runtime';

const API_URL = import.meta.env.PUBLIC_API_URL;

async function fetchGraphQL(
    text: string,
    variables: Variables
): Promise<GraphQLResponse> {
    try {
        const response = await fetch(
            `${API_URL}/graphql/`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                    query: text,
                    variables,
                }),
            }
        );
        const result = await response.json();
        return result as GraphQLResponse;
    } catch (error) {
        console.error('Error fetching GraphQL:', error);
        throw error;
    }
}

export default fetchGraphQL;