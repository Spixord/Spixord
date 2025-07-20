import { commitMutation, graphql } from 'react-relay';
import environment from '../../environment';
import type { SubmitArtistRoleApplicationMutation } from './__generated__/SubmitArtistRoleApplicationMutation.graphql';

const submitArtistRoleApplicationMutation = graphql`
    mutation SubmitArtistRoleApplicationMutation(
        $input: SubmitArtistRoleApplicationInput!
    ) {
        submitArtistRoleApplication(input: $input) {
            success
            clientMutationId
            error
            application {
                id
                appliedAt
                email
                legalName
                portfolioLink
                status
                userId
            }
        }
    }
`;

interface SubmitArtistRoleApplicationInput {
    input: {
        contactNumber?: string;
        description: string;
        email: string;
        experienceYears: number;
        governmentIdKey: string;
        legalName: string;
        portfolioLink: string;
        socialMediaLinks: string[];
        specialization: string;
        clientMutationId?: string;
    };
}

export function submitArtistRoleApplication(
    input: SubmitArtistRoleApplicationInput['input'],
    onCompleted: (
        response: SubmitArtistRoleApplicationMutation['response']
    ) => void,
    onError: (error: Error) => void
): void {
    commitMutation<SubmitArtistRoleApplicationMutation>(environment, {
        mutation: submitArtistRoleApplicationMutation,
        variables: { input },
        onCompleted,
        onError,
    });
}
