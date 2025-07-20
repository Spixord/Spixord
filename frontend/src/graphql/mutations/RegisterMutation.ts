import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { RegisterMutation } from './__generated__/RegisterMutation.graphql';

const registerMutation = graphql`
    mutation RegisterMutation($input: CreateUserInput!) {
        createUser(input: $input) {
            clientMutationId
        }
    }
`;

interface RegisterInput {
    input: {
        firstName: string;
        lastName: string;
        email: string;
        password: string;
        dateOfBirth: string;
        address: string;
        company: string;
        experience: number;
        gender: string;
        industry: string;
        jobTitle: string;
        preferredLang: string;
    };
}

export function registerUser(
    input: RegisterInput['input'],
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
