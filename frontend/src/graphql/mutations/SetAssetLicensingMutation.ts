// src/graphql/mutations/SetAssetLicensingMutation.ts
import { graphql } from 'react-relay';
import { commitMutation } from 'react-relay';
import environment from '../../environment';
import type {
    SetAssetLicensingMutation as SetAssetLicensingMutationType,
    SetAssetLicensingMutation$data,
    SetAssetLicensingMutation$variables,
    DownloadTypeEnum,
    LicenseTypeEnum,
} from './__generated__/SetAssetLicensingMutation.graphql';

const mutation = graphql`
    mutation SetAssetLicensingMutation(
        $input: SetAssetLicensingMutationInput!
    ) {
        setAssetLicensing(input: $input) {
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

export interface LicenseDetailsInput {
    licenseType: LicenseTypeEnum;
    customLicenseText?: string;
    attributionRequired?: boolean;
    commercialUseAllowed?: boolean;
    modificationsAllowed?: boolean;
    redistributionAllowed?: boolean;
    restrictions?: string[];
}

interface SetAssetLicensingCallbacks {
    onSuccess?: (response: SetAssetLicensingMutation$data) => void;
    onError?: (error: Error) => void;
}

export const setAssetLicensing = (
    assetId: string,
    downloadType: DownloadTypeEnum,
    licenseDetails: LicenseDetailsInput,
    callbacks?: SetAssetLicensingCallbacks
): void => {
    const variables: SetAssetLicensingMutation$variables = {
        input: {
            assetId,
            downloadType,
            licenseDetails: {
                licenseType: licenseDetails.licenseType,
                customLicenseText: licenseDetails.customLicenseText,
                attributionRequired:
                    licenseDetails.attributionRequired ?? false,
                commercialUseAllowed:
                    licenseDetails.commercialUseAllowed ?? false,
                modificationsAllowed:
                    licenseDetails.modificationsAllowed ?? false,
                redistributionAllowed:
                    licenseDetails.redistributionAllowed ?? false,
                restrictions: licenseDetails.restrictions ?? [],
            },
        },
    };

    commitMutation<SetAssetLicensingMutationType>(environment, {
        mutation,
        variables,
        onCompleted: (response, errors) => {
            if (errors && errors.length > 0) {
                callbacks?.onError?.(new Error(errors[0].message));
                return;
            }

            if (!response.setAssetLicensing?.success) {
                callbacks?.onError?.(
                    new Error(
                        response.setAssetLicensing?.error ||
                            'Unknown error occurred'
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
            const payload = store.getRootField('setAssetLicensing');
            if (!payload) return;

            const asset = payload.getLinkedRecord('asset');
            if (!asset) return;

            // Update the asset in the store
            const assetId = asset.getValue('assetId') as string;
            const existingAsset = store.get(assetId);

            if (existingAsset) {
                // Update download type
                existingAsset.setValue(downloadType, 'downloadType');

                // Update license details
                const licenseDetailsRecord =
                    asset.getLinkedRecord('licenseDetails');
                if (licenseDetailsRecord) {
                    existingAsset.setLinkedRecord(
                        licenseDetailsRecord,
                        'licenseDetails'
                    );
                }

                // Update timestamp
                existingAsset.setValue(
                    asset.getValue('updatedAt'),
                    'updatedAt'
                );
            }
        },
        optimisticUpdater: (store) => {
            const asset = store.get(assetId);
            if (!asset) return;

            // Optimistically update download type
            asset.setValue(downloadType, 'downloadType');

            // Create optimistic license details record
            const licenseDetailsRecord = store.create(
                `client:licenseDetails:${assetId}`,
                'LicenseDetailsType'
            );

            licenseDetailsRecord.setValue(
                licenseDetails.licenseType,
                'licenseType'
            );
            licenseDetailsRecord.setValue(
                licenseDetails.customLicenseText || '',
                'customLicenseText'
            );
            licenseDetailsRecord.setValue(
                licenseDetails.attributionRequired ?? false,
                'attributionRequired'
            );
            licenseDetailsRecord.setValue(
                licenseDetails.commercialUseAllowed ?? false,
                'commercialUseAllowed'
            );
            licenseDetailsRecord.setValue(
                licenseDetails.modificationsAllowed ?? false,
                'modificationsAllowed'
            );
            licenseDetailsRecord.setValue(
                licenseDetails.redistributionAllowed ?? false,
                'redistributionAllowed'
            );
            licenseDetailsRecord.setValue(
                licenseDetails.restrictions ?? [],
                'restrictions'
            );

            asset.setLinkedRecord(licenseDetailsRecord, 'licenseDetails');
            asset.setValue(new Date().toISOString(), 'updatedAt');
        },
    });
};

// Export types for use in components
export type {
    DownloadTypeEnum,
    LicenseTypeEnum,
} from './__generated__/SetAssetLicensingMutation.graphql';

// Convenience hook for React components
export const useSetAssetLicensing = () => {
    return (
        assetId: string,
        downloadType: DownloadTypeEnum,
        licenseDetails: LicenseDetailsInput,
        callbacks?: SetAssetLicensingCallbacks
    ) => {
        setAssetLicensing(assetId, downloadType, licenseDetails, callbacks);
    };
};
