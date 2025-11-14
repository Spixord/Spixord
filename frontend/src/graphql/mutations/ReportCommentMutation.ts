//graphql/mutations/ReportCommentMutation.ts
// Mutation to report a comment (anonymous allowed)
import { graphql } from 'react-relay';

export const ReportCommentMutation = graphql`
    mutation ReportCommentMutation($input: ReportCommentMutationInput!) {
        reportComment(input: $input) {
            success
            error
        }
    }
`;
