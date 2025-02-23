import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { GeneratePresignedUploadUrlMutation } from './__generated__/GeneratePresignedUploadUrlMutation.graphql';

const generatePresignedUploadUrlMutation = graphql`
    mutation GeneratePresignedUploadUrlMutation(
        $input: GeneratePresignedUploadUrlMutationInput!
    ) {
        generatePresignedUploadUrl(input: $input) {
            uploadUrl
            fileKey
            error
        }
    }
`;

interface GeneratePresignedUploadUrlInput {
    input: {
        fileName: string;
        fileType: string;
    };
}

export function generatePresignedUploadUrl(
    input: GeneratePresignedUploadUrlInput['input'],
    onCompleted: (
        response: GeneratePresignedUploadUrlMutation['response']
    ) => void,
    onError: (error: Error) => void
): void {
    commitMutation<GeneratePresignedUploadUrlMutation>(environment, {
        mutation: generatePresignedUploadUrlMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
