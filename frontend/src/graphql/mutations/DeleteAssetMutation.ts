// src/graphql/mutations/DeleteAssetMutation.ts
import { graphql } from 'react-relay';
import { commitMutation } from 'react-relay';
import environment from '../../environment';
import { ConnectionHandler } from 'relay-runtime';
import type {
    DeleteAssetMutation as DeleteAssetMutationType,
    DeleteAssetMutation$data,
    DeleteAssetMutation$variables,
} from './__generated__/DeleteAssetMutation.graphql';

const mutation = graphql`
    mutation DeleteAssetMutation($input: DeleteAssetMutationInput!) {
        deleteAsset(input: $input) {
            success
            error
        }
    }
`;

interface DeleteAssetCallbacks {
    onSuccess?: (response: DeleteAssetMutation$data) => void;
    onError?: (error: Error) => void;
}

export const deleteAsset = (
    assetId: string,
    callbacks?: DeleteAssetCallbacks
): void => {
    const variables: DeleteAssetMutation$variables = {
        input: {
            assetId,
        },
    };

    commitMutation<DeleteAssetMutationType>(environment, {
        mutation,
        variables,
        onCompleted: (response, errors) => {
            if (errors && errors.length > 0) {
                callbacks?.onError?.(new Error(errors[0].message));
                return;
            }

            if (!response.deleteAsset?.success) {
                callbacks?.onError?.(
                    new Error(
                        response.deleteAsset?.error || 'Unknown error occurred'
                    )
                );
                return;
            }

            callbacks?.onSuccess?.(response);
        },
        onError: (error) => {
            callbacks?.onError?.(error);
        },
        updater: (store) => {
            // Remove the asset from all connections
            const root = store.getRoot();

            // Remove from my assets connection
            const myAssetsConnection = ConnectionHandler.getConnection(
                root,
                'StudioScreen_myAssets'
            );

            if (myAssetsConnection) {
                ConnectionHandler.deleteNode(myAssetsConnection, assetId);
            }

            // Remove from marketplace assets connection if it exists
            const marketplaceConnection = ConnectionHandler.getConnection(
                root,
                'Marketplace_marketplaceAssets'
            );

            if (marketplaceConnection) {
                ConnectionHandler.deleteNode(marketplaceConnection, assetId);
            }

            // Remove from all assets connection if it exists
            const allAssetsConnection = ConnectionHandler.getConnection(
                root,
                'AllAssets_allAssets'
            );

            if (allAssetsConnection) {
                ConnectionHandler.deleteNode(allAssetsConnection, assetId);
            }

            // Delete the asset record from the store
            store.delete(assetId);
        },
        optimisticUpdater: (store) => {
            // Optimistically remove the asset from connections
            const root = store.getRoot();

            // Remove from my assets connection
            const myAssetsConnection = ConnectionHandler.getConnection(
                root,
                'StudioScreen_myAssets'
            );

            if (myAssetsConnection) {
                ConnectionHandler.deleteNode(myAssetsConnection, assetId);
            }

            // Remove from marketplace connection
            const marketplaceConnection = ConnectionHandler.getConnection(
                root,
                'Marketplace_marketplaceAssets'
            );

            if (marketplaceConnection) {
                ConnectionHandler.deleteNode(marketplaceConnection, assetId);
            }

            // Remove from all assets connection
            const allAssetsConnection = ConnectionHandler.getConnection(
                root,
                'AllAssets_allAssets'
            );

            if (allAssetsConnection) {
                ConnectionHandler.deleteNode(allAssetsConnection, assetId);
            }
        },
    });
};

// Convenience function for React components with environment handling
export const useDeleteAsset = () => {
    return (assetId: string, callbacks?: DeleteAssetCallbacks) => {
        deleteAsset(assetId, callbacks);
    };
};
