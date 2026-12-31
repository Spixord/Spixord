import { graphql } from 'react-relay';

export const WaitlistCountQuery = graphql`
    query WaitlistCountQuery {
        waitlistCount
    }
`;
