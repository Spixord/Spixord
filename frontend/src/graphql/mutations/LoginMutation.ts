import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { LoginMutation } from './__generated__/LoginMutation.graphql';

interface LoginInput {
    input: {
        email: string;
        password: string;
    };
}

const loginMutation = graphql`
    mutation LoginMutation($input: LoginInput!) {
        login(input: $input) {
            success
            errors
            user {
                id
                firstName
                lastName
                email
                company
                dateOfBirth
                experience
                address
                gender
                jobTitle
                preferredLang
                industry
                isActive
                isAdmin
                isVerified
                createdAt
                updatedAt
                roles {
                    name
                }
            }
        }
    }
`;

export function loginUser(
    input: LoginInput['input'],
    onCompleted: (response: LoginMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<LoginMutation>(environment, {
        mutation: loginMutation,
        variables: { input },
        onCompleted: (response) => onCompleted(response),
        onError,
    });
}
