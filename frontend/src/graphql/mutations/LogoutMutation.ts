import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import { LogoutMutation } from '@graphql/mutations/__generated__/LogoutMutation.graphql';

const logoutMutation = graphql`
    mutation LogoutMutation {
        deleteTokenCookie(input: {}) {
            deleted
        }
        deleteRefreshTokenCookie(input: {}) {
            deleted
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
        onCompleted: (response) => {
            console.log('Logout successful:', response);
            onCompleted(response);
        },
        onError,
    });
}
