import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { VerifyEmailMutation } from './__generated__/VerifyEmailMutation.graphql';

const verifyEmailMutation = graphql`
    mutation VerifyEmailMutation($input: VerifyEmailWithCodeInput!) {
        verifyEmail(input: $input) {
            clientMutationId
            success
            errors
        }
    }
`;

interface VerifyEmailWithCodeInput {
    input: {
        email: string;
        code: string;
    };
}

export function verifyEmail(
    input: VerifyEmailWithCodeInput['input'],
    onCompleted: (response: VerifyEmailMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<VerifyEmailMutation>(environment, {
        mutation: verifyEmailMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
