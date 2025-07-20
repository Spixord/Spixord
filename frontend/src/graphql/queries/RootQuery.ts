import { graphql } from 'react-relay';

export const RootQuery = graphql`
    query RootQuery {
        isAuthenticated
        me {
            id
            firstName
            lastName
            email
            company
            dateOfBirth
            experience
            address
            gender
            jobTitle
            preferredLang
            industry
            isActive
            isAdmin
            isVerified
            createdAt
            updatedAt
            roles {
                name
            }
        }
    }
`;
