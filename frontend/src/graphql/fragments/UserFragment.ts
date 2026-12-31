import { graphql } from 'react-relay';

export const UserFragment = graphql`
    fragment UserFragment on UserNode {
        id
        firstName
        lastName
        email
        company
        dateOfBirth
        experience
        gender
        jobTitle
        preferredLang
        industry
        isActive
        isAdmin
        createdAt
        updatedAt
    }
`;
