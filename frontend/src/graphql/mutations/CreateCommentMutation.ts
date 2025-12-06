//graphql/mutations/CreateCommentMutation.ts
// Mutation to create a new comment
import { graphql } from 'react-relay';

export const CreateCommentMutation = graphql`
    mutation CreateCommentMutation($input: CreateCommentMutationInput!) {
        createComment(input: $input) {
            success
            error
            comment {
                ...CommentFragment
            }
        }
    }
`;
