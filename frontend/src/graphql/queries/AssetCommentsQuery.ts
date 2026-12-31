//graphql/queries/AssetCommentsQuery.ts
// Query to fetch paginated comments for an asset (cursor-based)
import { graphql } from 'react-relay';

export const AssetCommentsQuery = graphql`
    query AssetCommentsQuery(
        $assetId: String!
        $first: Int = 10
        $after: String
    ) {
        assetComments(assetId: $assetId, first: $first, after: $after) {
            edges {
                cursor
                node {
                    ...CommentFragment
                }
            }
            pageInfo {
                hasNextPage
                endCursor
            }
        }
    }
`;
