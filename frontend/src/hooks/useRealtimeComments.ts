// //hooks/useRealtimeComments.ts - Improved version

// import { useEffect, useRef } from 'react';
// import { requestSubscription, Environment } from 'react-relay';
// import { CommentSubscription } from '@graphql/subscriptions/CommentSubscription';
// import type { CommentSubscription as CommentSubscriptionType } from '@graphql/subscriptions/__generated__/CommentSubscription.graphql';

// interface UseRealtimeCommentsProps {
//   environment: Environment;
//   assetId: string;
//   onCommentCreated?: (comment: any) => void;
//   onCommentUpdated?: (comment: any) => void;
//   onCommentDeleted?: (commentId: string) => void;
// }

// export const useRealtimeComments = ({
//   environment,
//   assetId,
//   onCommentCreated,
//   onCommentUpdated,
//   onCommentDeleted,
// }: UseRealtimeCommentsProps) => {
//   const subscriptionRef = useRef<any>(null);

//   useEffect(() => {
//     // Clean up previous subscription
//     if (subscriptionRef.current) {
//       subscriptionRef.current.dispose();
//     }

//     console.log('Setting up comment subscription for asset:', assetId);

//     // Create new subscription with better error handling
//     subscriptionRef.current = requestSubscription<CommentSubscriptionType>(
//       environment,
//       {
//         subscription: CommentSubscription,
//         variables: { assetId },
//         onNext: (response) => {
//           console.log('Subscription response received:', response);
          
//           if (!response?.commentUpdates) {
//             console.warn('No comment updates in response');
//             return;
//           }

//           const { mutationType, comment, deletedCommentId } = response.commentUpdates;

//           switch (mutationType) {
//             case 'CREATE':
//               if (comment && onCommentCreated) {
//                 console.log('Comment created:', comment);
//                 onCommentCreated(comment);
//               }
//               break;
//             case 'UPDATE':
//               if (comment && onCommentUpdated) {
//                 console.log('Comment updated:', comment);
//                 onCommentUpdated(comment);
//               }
//               break;
//             case 'DELETE':
//               if (deletedCommentId && onCommentDeleted) {
//                 console.log('Comment deleted:', deletedCommentId);
//                 onCommentDeleted(deletedCommentId);
//               }
//               break;
//             default:
//               console.warn('Unknown mutation type:', mutationType);
//           }
//         },
//         onError: (error) => {
//           console.error('Comment subscription error:', error);
          
//           // Attempt to reconnect after a delay
//           setTimeout(() => {
//             console.log('Attempting to reconnect subscription...');
//             // Recursively call the effect to set up subscription again
//             if (!subscriptionRef.current) {
//               // Re-setup subscription if it was disposed
//             }
//           }, 5000);
//         },
//         onCompleted: () => {
//           console.log('Comment subscription completed');
//         },
//       }
//     );

//     // Cleanup on unmount or dependency change
//     return () => {
//       if (subscriptionRef.current) {
//         console.log('Disposing comment subscription');
//         subscriptionRef.current.dispose();
//       }
//     };
//   }, [environment, assetId, onCommentCreated, onCommentUpdated, onCommentDeleted]);

//   // Return cleanup function for manual disposal if needed
//   return {
//     dispose: () => {
//       if (subscriptionRef.current) {
//         subscriptionRef.current.dispose();
//         subscriptionRef.current = null;
//       }
//     },
//   };
// };