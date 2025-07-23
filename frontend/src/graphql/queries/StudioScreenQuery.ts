import { graphql } from 'react-relay';

export const StudioScreenQuery = graphql`
    query StudioScreenQuery {
        myAssets {
            assetId
            title
            status
            isPublished
            price  
            previewImage {
                downloadUrl
            }
            mainModelFile {
                downloadUrl
            }
        }
    }
`;
