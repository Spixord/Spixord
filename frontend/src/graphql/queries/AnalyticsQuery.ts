// frontend/queries/AnalyticsQuery.ts
import { graphql } from 'react-relay';

export const AnalyticsQuery = graphql`
    query AnalyticsQuery($assetId: String!) {
        assetAnalytics(assetId: $assetId) {
            totalViews
            totalLikes
            totalDownloads
            totalPurchases
            totalRevenue
            performanceScore
            dailyMetrics {
                assetId
                metricDate
                views
                likes
                downloads
                purchases
                revenue
                searchImpressions
                conversionRate
            }
        }
    }
`;
