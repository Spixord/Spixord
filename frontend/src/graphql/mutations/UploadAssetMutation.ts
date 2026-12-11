import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { UploadAssetMutationGenerateAssetUploadUrlsMutation } from './__generated__/UploadAssetMutationGenerateAssetUploadUrlsMutation.graphql';
import type { UploadAssetMutationCompleteAssetUploadMutation } from './__generated__/UploadAssetMutationCompleteAssetUploadMutation.graphql';

// Mutation to generate presigned URLs for asset file uploads
const generateAssetUploadUrlsMutation = graphql`
    mutation UploadAssetMutationGenerateAssetUploadUrlsMutation(
        $input: GenerateAssetUploadUrlsMutationInput!
    ) {
        generateAssetUploadUrls(input: $input) {
            assetId
            uploadUrls
            fileKeys
            previewUploadUrl
            previewFileKey
            error
        }
    }
`;

export type FileUploadInput = {
    filename: string;
    contentType?: string;
    size?: number;
    isPrimary?: boolean;
    purpose: string;
};

export type GenerateAssetInput = {
    title: string;
    description?: string;
    format: string;
    assetType: string;
    polyCount?: string;
    resolution?: string;
    textureType?: string;
    environmentType?: string;
    dynamicRange?: string;
    rigType?: string;
    boneCount?: string;
    uvStatus?: string;
    category?: string;
    tags?: Array<string>;
    files: Array<FileUploadInput>;
    previewImage: FileUploadInput;
};

export function generateAssetUploadUrls(
    input: GenerateAssetInput,
    onCompleted: (
        response: UploadAssetMutationGenerateAssetUploadUrlsMutation['response']
    ) => void,
    onError: (error: Error) => void
): void {
    // Prepare files array to match GraphQL FileUploadInput type
    const files = input.files.map((file) => ({
        filename: file.filename,
        contentType: file.contentType || '',
        size: file.size || 0,
        isPrimary: file.isPrimary || false,
        purpose: file.purpose,
    }));

    const preview = {
        filename: input.previewImage.filename,
        contentType: input.previewImage.contentType || '',
        size: input.previewImage.size || 0,
        isPrimary: true, // always primary
        purpose: input.previewImage.purpose,
    };

    const variables = {
        input: {
            title: input.title,
            description: input.description || '',
            format: input.format,
            assetType: input.assetType,
            polyCount: input.polyCount
                ? parseInt(input.polyCount, 10)
                : undefined,
            resolution: input.resolution || 'na',
            textureType: input.textureType || '',
            environmentType: input.environmentType || '',
            dynamicRange: input.dynamicRange || '',
            rigType: input.rigType || '',
            boneCount: input.boneCount || '',
            uvStatus: input.uvStatus || '',
            category: input.category || '',
            tags: input.tags || [],
            files,
            previewImage: preview,
        },
    };

    commitMutation<UploadAssetMutationGenerateAssetUploadUrlsMutation>(
        environment,
        {
            mutation: generateAssetUploadUrlsMutation,
            variables,
            onCompleted,
            onError,
        }
    );
}

// Mutation to complete the asset upload by verifying files
const completeAssetUploadMutation = graphql`
    mutation UploadAssetMutationCompleteAssetUploadMutation(
        $input: CompleteAssetUploadMutationInput!
    ) {
        completeAssetUpload(input: $input) {
            success
            error
            asset {
                status
            }
        }
    }
`;

export function completeAssetUpload(
    assetId: string,
    onCompleted: (
        response: UploadAssetMutationCompleteAssetUploadMutation['response']
    ) => void,
    onError: (error: Error) => void
): void {
    const variables = { input: { assetId } };

    commitMutation<UploadAssetMutationCompleteAssetUploadMutation>(
        environment,
        {
            mutation: completeAssetUploadMutation,
            variables,
            onCompleted,
            onError,
        }
    );
}
