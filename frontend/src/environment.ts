//environment.ts
import {
    Environment,
    GraphQLResponse,
    Network,
    RecordSource,
    RequestParameters,
    Store,
    Variables,
} from 'relay-runtime';
import NProgress from 'nprogress';
import '@assets/css/nprogress.css';
import fetchGraphQL from './fetchGraphQL';

NProgress.configure({ showSpinner: false });

async function fetchRelay(
    params: RequestParameters,
    variables: Variables
): Promise<GraphQLResponse> {
    if (!params.text) {
        throw new Error('Missing query text in RequestParameters');
    }
    NProgress.start();
    try {
        return await fetchGraphQL(params.text, variables);
    } finally {
        NProgress.done();
    }
}

export default new Environment({
    network: Network.create(fetchRelay),
    store: new Store(new RecordSource()),
});
