import { graphql } from 'react-relay';

// Common query for fetching published assets by type
export const MarketLandingQuery = graphql`
    query MarketLandingQuery($assetType: String!) {
        assetsByType(assetType: $assetType) {
            assetId
            title
            description
            status
            isPublished
            price
            polyCount
            resolution
            category
            tags
            previewImage {
                downloadUrl
            }
            mainModelFile {
                downloadUrl
            }
            files {
                fileId
                name
                originalName
                fileType
                contentType
                size
                s3Key
                s3Bucket
                uploadedAt
                isPrimary
                downloadUrl
            }
        }
    }
`;
