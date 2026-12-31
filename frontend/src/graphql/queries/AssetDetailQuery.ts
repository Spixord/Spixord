import { graphql } from 'react-relay';

export const AssetDetailQuery = graphql`
    query AssetDetailQuery($id: String!) {
        asset(assetId: $id) {
            assetId
            title
            description
            format
            polyCount
            textureType
            environmentType
            dynamicRange
            rigType
            boneCount
            uvStatus
            status
            isPublished
            price
            tags
            category
            uploadedAt: uploadedAt
            previewImage: previewImage {
                downloadUrl
            }
            mainModelFile: mainModelFile {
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
