import { graphql } from 'react-relay';

export const VerifyEmailMutation = graphql`
    mutation VerifyEmailMutation($input: VerifyEmailInput!) {
        verifyEmail(input: $input) {
            success
            errors
        }
    }
`;
