import { graphql } from 'react-relay';

export const AssetDetailQuery = graphql`
    query AssetDetailQuery($id: String!) {
        asset(assetId: $id) {
            assetId
            title
            description
            format
            polyCount
            status
            isPublished
            price
            tags
            category
            uploadedAt: uploadedAt
            previewImage: previewImage {
                downloadUrl
            }
            totalFiles
            files {
                fileId
                name
                fileType
                s3Key
                downloadUrl
            }
        }
    }
`;
