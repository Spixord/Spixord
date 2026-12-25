import { graphql } from 'react-relay';

export const MyArtistApplicationQuery = graphql`
    query MyArtistApplicationQuery {
        myArtistApplication {
            id
            status
            legalName
            email
            contactNumber
            portfolioLink
            socialMediaLinks
            experienceYears
            specialization
            description
            appliedAt
            reviewedAt
            reviewNote
        }
    }
`;
