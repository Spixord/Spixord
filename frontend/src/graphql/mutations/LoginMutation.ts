import { graphql, commitMutation } from 'react-relay';
import environment from '../../environment';
import type { LoginMutation } from './__generated__/LoginMutation.graphql';

const loginMutation = graphql`
    mutation LoginMutation($input: ObtainJSONWebTokenInput!) {
        tokenAuth(input: $input) {
            clientMutationId
            token
            user {
                id
                email
                firstName
                lastName
            }
        }
    }
`;

interface LoginInput {
    input: {
        email: string;
        password: string;
    };
}

export function loginUser(
    input: LoginInput['input'],
    onCompleted: (response: LoginMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<LoginMutation>(environment, {
        mutation: loginMutation,
        variables: { input },
        onCompleted,
        onError,
        updater: (store) => {
            const payload = store.getRootField('tokenAuth');
            if (!payload) {
                console.error('No tokenAuth in response');
                return;
            }
            const token = payload.getValue('token');
            const user = payload.getLinkedRecord('user');
            if (user) {
                const userId = user.getValue('id');
                store.get(userId)?.setValue(token, 'token');
            }
        },
    });
}
