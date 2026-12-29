const APPLICATION_FIELDS = `
    id userId legalName email specialization experienceYears
    status appliedAt reviewedAt reviewedBy
`;

export const DASHBOARD_STATS_QUERY = `
query AdminDashboardStats {
  adminDashboardStats {
    totalUsers verifiedUsers activeUsers newUsers7d newUsers30d
    applicationsByStatus { status count }
    pendingApplications oldestPendingAppliedAt avgReviewHours
    signupsLast30Days { date count }
    generatedAt
  }
}`;

export const APPLICATIONS_QUERY = `
query AdminApplications($status: String, $search: String, $page: Int, $pageSize: Int) {
  adminApplications(status: $status, search: $search, page: $page, pageSize: $pageSize) {
    items { ${APPLICATION_FIELDS} }
    total page pageSize
  }
}`;

export const DECIDE_MUTATION = `
mutation DecideApplication($applicationId: UUID!, $decision: AdminApplicationDecision!, $note: String) {
  decideApplication: adminDecideApplication(applicationId: $applicationId, decision: $decision, note: $note) {
    ${APPLICATION_FIELDS}
  }
}`;

export const GOV_ID_LINK_MUTATION = `
mutation RequestGovernmentIdLink($applicationId: UUID!) {
  requestGovernmentIdLink: adminRequestGovernmentIdLink(applicationId: $applicationId) { url expiresIn }
}`;
