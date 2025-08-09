import { GraphQLResponse, Variables } from 'relay-runtime';

async function fetchGraphQL(
    text: string,
    variables: Variables
): Promise<GraphQLResponse> {
    try {
        const response = await fetch(
            `${import.meta.env.VITE_REACT_APP_API_URL}/graphql/`,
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
