import { commitMutation, graphql } from 'react-relay';
import type { JoinWaitlistMutation } from './__generated__/JoinWaitlistMutation.graphql';
import environment from '../../environment';

const joinWaitlistMutation = graphql`
    mutation JoinWaitlistMutation($input: JoinWaitlistInput!) {
        joinWaitlist(input: $input) {
            clientMutationId
            success
            errors
        }
    }
`;

interface JoinWaitlistInput {
    input: {
        email: string;
    };
}

export function joinWaitlist(
    input: JoinWaitlistInput['input'],
    onCompleted: (response: JoinWaitlistMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<JoinWaitlistMutation>(environment, {
        mutation: joinWaitlistMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
