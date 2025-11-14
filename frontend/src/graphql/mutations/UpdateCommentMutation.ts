//graphql/mutations/UpdateCommentMutation.ts
// Mutation to update an existing comment (owner only)
import { graphql } from 'react-relay';

export const UpdateCommentMutation = graphql`
    mutation UpdateCommentMutation($input: UpdateCommentMutationInput!) {
        updateComment(input: $input) {
            success
            error
            comment {
                ...CommentFragment
            }
        }
    }
`;
