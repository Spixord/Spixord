// src/graphql/mutations/PublishAssetMutation.ts
import { graphql } from 'react-relay';
import { commitMutation } from 'react-relay';
import environment from '../../environment';
import { ConnectionHandler } from 'relay-runtime';
import type {
    PublishAssetMutation as PublishAssetMutationType,
    PublishAssetMutation$data,
    PublishAssetMutation$variables,
} from './__generated__/PublishAssetMutation.graphql';

const mutation = graphql`
    mutation PublishAssetMutation($input: PublishAssetMutationInput!) {
        publishAsset(input: $input) {
            asset {
                assetId
                title
                description
                format
                polyCount
                resolution
                status
                uploadedBy
                uploadedAt
                updatedAt
                isPublished
                price
                tags
                category
                assetType
                downloadType
                licenseDetails {
                    licenseType
                    customLicenseText
                    attributionRequired
                    commercialUseAllowed
                    modificationsAllowed
                    redistributionAllowed
                    restrictions
                }
                totalFiles
                mainModelFile {
                    fileId
                    name
                    originalName
                    fileType
                    contentType
                    size
                    s3Key
                    s3Bucket
                    uploadedAt
                    isPrimary
                    downloadUrl
                }
                previewImage {
                    fileId
                    name
                    originalName
                    fileType
                    contentType
                    size
                    s3Key
                    s3Bucket
                    uploadedAt
                    isPrimary
                    downloadUrl
                }
                files {
                    fileId
                    name
                    originalName
                    fileType
                    contentType
                    size
                    s3Key
                    s3Bucket
                    uploadedAt
                    isPrimary
                    downloadUrl
                }
            }
            success
            error
        }
    }
`;

interface PublishAssetCallbacks {
    onSuccess?: (response: PublishAssetMutation$data) => void;
    onError?: (error: Error) => void;
}

export const publishAsset = (
    assetId: string,
    price?: number,
    callbacks?: PublishAssetCallbacks
): void => {
    const variables: PublishAssetMutation$variables = {
        input: {
            assetId,
            ...(price !== undefined && { price }),
        },
    };

    commitMutation<PublishAssetMutationType>(environment, {
        mutation,
        variables,
        onCompleted: (response, errors) => {
            if (errors && errors.length > 0) {
                callbacks?.onError?.(new Error(errors[0].message));
                return;
            }

            if (!response.publishAsset?.success) {
                callbacks?.onError?.(
                    new Error(
                        response.publishAsset?.error || 'Unknown error occurred'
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
            const payload = store.getRootField('publishAsset');
            if (!payload) return;

            const asset = payload.getLinkedRecord('asset');
            if (!asset) return;

            // Update my assets connection
            const root = store.getRoot();
            const myAssetsConnection = ConnectionHandler.getConnection(
                root,
                'StudioScreen_myAssets'
            );

            if (myAssetsConnection) {
                const assetId = asset.getValue('assetId') as string;
                const existingAsset = store.get(assetId);
                if (existingAsset) {
                    existingAsset.setValue(true, 'isPublished');
                    existingAsset.setValue('published', 'status');
                    if (variables.input.price !== undefined) {
                        existingAsset.setValue(variables.input.price, 'price');
                    }
                    existingAsset.setValue(
                        asset.getValue('updatedAt'),
                        'updatedAt'
                    );
                }
            }

            // Add to marketplace connection
            const marketplaceConnection = ConnectionHandler.getConnection(
                root,
                'Marketplace_marketplaceAssets'
            );

            if (marketplaceConnection && asset) {
                const edge = ConnectionHandler.createEdge(
                    store,
                    marketplaceConnection,
                    asset,
                    'AssetEdge'
                );

                if (edge) {
                    ConnectionHandler.insertEdgeAfter(
                        marketplaceConnection,
                        edge
                    );
                }
            }
        },
        optimisticUpdater: (store) => {
            const asset = store.get(assetId);
            if (asset) {
                asset.setValue(true, 'isPublished');
                asset.setValue('published', 'status');
                if (price !== undefined) {
                    asset.setValue(price, 'price');
                }
                asset.setValue(new Date().toISOString(), 'updatedAt');
            }
        },
    });
};

// Convenience function for React components with environment handling
export const usePublishAsset = () => {
    return (
        assetId: string,
        price?: number,
        callbacks?: PublishAssetCallbacks
    ) => {
        publishAsset(assetId, price, callbacks);
    };
};
