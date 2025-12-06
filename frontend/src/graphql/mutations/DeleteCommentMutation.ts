//graphql/mutations/DeleteCommentMutation.ts
// Mutation to soft-delete a comment (owner or moderator)
import { graphql } from 'react-relay';

export const DeleteCommentMutation = graphql`
    mutation DeleteCommentMutation($input: DeleteCommentMutationInput!) {
        deleteComment(input: $input) {
            success
            error
        }
    }
`;
