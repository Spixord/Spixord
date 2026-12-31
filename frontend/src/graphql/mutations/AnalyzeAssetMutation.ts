import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { AnalyzeAssetMutation } from './__generated__/AnalyzeAssetMutation.graphql';

const mutation = graphql`
    mutation AnalyzeAssetMutation($input: AnalyzeAssetMutationInput!) {
        analyzeAsset(input: $input) {
            success
            error
            result {
                json
            }
        }
    }
`;

export function analyzeAsset(
    assetId: string,
    onCompleted: (resp: AnalyzeAssetMutation['response']) => void,
    onError: (err: Error) => void
) {
    commitMutation<AnalyzeAssetMutation>(environment, {
        mutation,
        variables: { input: { assetId } },
        onCompleted,
        onError,
    });
}
