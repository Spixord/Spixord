// //graphql/subscriptions/CommentSubscription.ts
// import { graphql } from "react-relay";

// export const CommentSubscription = graphql`
//   subscription CommentSubscription($assetId: String!) {
//     commentUpdates(assetId: $assetId) {
//       mutationType
//       assetId
//       comment {
//         ...CommentFragment
//       }
//       deletedCommentId
//     }
//   }
// `;
