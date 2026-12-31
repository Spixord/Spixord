import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { SendVerificationCodeMutation } from './__generated__/SendVerificationCodeMutation.graphql';

const sendVerificationCodeMutation = graphql`
    mutation SendVerificationCodeMutation($input: SendVerificationCodeInput!) {
        sendVerificationEmail(input: $input) {
            clientMutationId
            success
            errors
        }
    }
`;

interface SendVerificationCodeInput {
    input: {
        email: string;
    };
}

export function sendVerificationEmail(
    input: SendVerificationCodeInput['input'],
    onCompleted: (response: SendVerificationCodeMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<SendVerificationCodeMutation>(environment, {
        mutation: sendVerificationCodeMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
