import {
    Environment,
    Network,
    RecordSource,
    Store,
    RequestParameters,
    Variables,
    GraphQLResponse,
} from 'relay-runtime';
import fetchGraphQL from './fetchGraphQL';

async function fetchRelay(
    params: RequestParameters,
    variables: Variables
): Promise<GraphQLResponse> {
    if (!params.text) {
        throw new Error('Missing query text in RequestParameters');
    }

    return fetchGraphQL(params.text, variables);
}

export default new Environment({
    network: Network.create(fetchRelay),
    store: new Store(new RecordSource()),
});
