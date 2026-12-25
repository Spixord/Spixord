import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type {
    CreateUserInput,
    RegisterMutation,
} from './__generated__/RegisterMutation.graphql';

const registerMutation = graphql`
    mutation RegisterMutation($input: CreateUserInput!) {
        createUser(input: $input) {
            clientMutationId
            success
            errors
        }
    }
`;

export function registerUser(
    input: CreateUserInput,
    onCompleted: (response: RegisterMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<RegisterMutation>(environment, {
        mutation: registerMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
