// UploadAssetMutation.ts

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
    polyCount?: number;
    resolution?: string;
    category?: string;
    tags?: Array<string>;
    files: Array<FileUploadInput>;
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

    const variables = {
        input: {
            title: input.title,
            description: input.description || '',
            format: input.format,
            assetType: input.assetType,
            polyCount: input.polyCount || null,
            resolution: input.resolution || 'na',
            category: input.category || '',
            tags: input.tags || [],
            files,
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
