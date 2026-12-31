import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { UpdateUserDetailsMutation } from './__generated__/UpdateUserDetailsMutation.graphql';

const updateUserDetailsMutation = graphql`
    mutation UpdateUserDetailsMutation($input: UpdateUserDetailsInput!) {
        updateUserDetails(input: $input) {
            clientMutationId
            user {
                id
                firstName
                lastName
                email
                dateOfBirth
                address
                company
                experience
                gender
                industry
                jobTitle
                preferredLang
            }
            success
            error
        }
    }
`;

interface UpdateUserDetailsInput {
    input: {
        firstName?: string;
        lastName?: string;
        dateOfBirth?: string;
        address?: string;
        company?: string;
        experience?: number;
        gender?: string;
        industry?: string;
        jobTitle?: string;
        preferredLang?: string;
    };
}

export function updateUserDetails(
    input: UpdateUserDetailsInput['input'],
    onCompleted: (response: UpdateUserDetailsMutation['response']) => void,
    onError: (error: Error) => void
): void {
    commitMutation<UpdateUserDetailsMutation>(environment, {
        mutation: updateUserDetailsMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
