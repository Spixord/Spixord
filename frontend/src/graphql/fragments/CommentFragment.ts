//graphql/fragments/CommentFragment.ts
// GraphQL fragment for a Comment node
import { graphql } from 'react-relay';

export const CommentFragment = graphql`
    fragment CommentFragment on CommentType {
        commentId
        assetId
        userId
        authorDisplayName
        content
        createdAt
        editedAt
        parentId
        status
        reports
    }
`;
