export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface AdminApplication {
    id: string;
    userId: string;
    legalName: string;
    email: string;
    specialization: string;
    experienceYears: number;
    status: ApplicationStatus;
    appliedAt: string;
    reviewedAt: string | null;
    reviewedBy: string | null;
}

export interface ApplicationPage {
    items: AdminApplication[];
    total: number;
    page: number;
    pageSize: number;
}

export interface DashboardStats {
    totalUsers: number;
    verifiedUsers: number;
    activeUsers: number;
    newUsers7d: number;
    newUsers30d: number;
    applicationsByStatus: { status: ApplicationStatus; count: number }[];
    pendingApplications: number;
    oldestPendingAppliedAt: string | null;
    avgReviewHours: number | null;
    signupsLast30Days: { date: string; count: number }[];
    generatedAt: string;
}
