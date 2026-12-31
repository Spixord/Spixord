import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { VerifyWaitlistEmailMutation } from './__generated__/VerifyWaitlistEmailMutation.graphql';

const verifyWaitlistEmailMutation = graphql`
    mutation VerifyWaitlistEmailMutation($input: VerifyWaitlistEmailInput!) {
        verifyWaitlistEmail(input: $input) {
            clientMutationId
            success
            errors
        }
    }
`;

interface VerifyWaitlistEmailInput {
    input: {
        email: string;
        code: string;
    };
}

export function verifyWaitlistEmail(
    input: VerifyWaitlistEmailInput['input'],
    onCompleted: (response: VerifyWaitlistEmailMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<VerifyWaitlistEmailMutation>(environment, {
        mutation: verifyWaitlistEmailMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
