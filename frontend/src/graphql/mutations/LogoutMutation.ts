import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { LogoutMutation } from '@graphql/mutations/__generated__/LogoutMutation.graphql';

const logoutMutation = graphql`
    mutation LogoutMutation {
        logout(input: {}) {
            success
        }
    }
`;

export function logoutUser(
    onCompleted: (response: LogoutMutation['response']) => void,
    onError: (error: Error) => void
) {
    commitMutation<LogoutMutation>(environment, {
        mutation: logoutMutation,
        variables: {},
        onCompleted: (response) => onCompleted(response),
        onError,
    });
}
