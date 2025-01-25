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
                credentials: 'include', // Automatically includes HttpOnly cookies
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
