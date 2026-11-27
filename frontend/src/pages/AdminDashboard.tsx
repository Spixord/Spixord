import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MegaMenu } from '@layouts/MegaMenu';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { StatsPanel } from '@features/admin/StatsPanel';
import { ApplicationsPanel } from '@features/admin/ApplicationsPanel';
import { DASHBOARD_STATS_QUERY } from '@features/admin/queries';
import { DashboardStats } from '@features/admin/types';
import { useAdminQuery } from '@features/admin/useAdminQuery';
import {
    AdminApiError,
    isAuthError,
    isForbidden,
} from '@features/admin/adminClient';

const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [fatal, setFatal] = useState<AdminApiError | null>(null);

    const stats = useAdminQuery<{ adminDashboardStats: DashboardStats }>(
        DASHBOARD_STATS_QUERY
    );

    const handleError = useCallback((e: AdminApiError) => setFatal(e), []);

    useEffect(() => {
        if (stats.error) setFatal(stats.error);
    }, [stats.error]);

    useEffect(() => {
        if (fatal && isAuthError(fatal)) navigate('/login', { replace: true });
    }, [fatal, navigate]);

    if (fatal && isForbidden(fatal)) {
        return (
            <div className="w-full">
                <MegaMenu classname="z-10" />
                <div className="mx-auto mt-24 max-w-md text-center">
                    <Heading text="Access denied" level={1} variant="page" />
                    <Text color="muted">
                        Your account does not have platform admin access.
                    </Text>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full">
            <MegaMenu classname="z-10" />
            <div className="mx-auto max-w-6xl px-6 py-10">
                <div className="mb-6 flex items-center justify-between">
                    <Heading text="Admin Console" level={1} variant="page" />
                    <button
                        onClick={stats.refetch}
                        className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100 dark:border-neutral-600 dark:hover:bg-neutral-800"
                    >
                        Refresh
                    </button>
                </div>

                {fatal && !isAuthError(fatal) && (
                    <p role="alert" className="mb-4 text-sm text-red-500">
                        {fatal.message}
                    </p>
                )}

                <section className="mb-10">
                    <StatsPanel
                        stats={stats.data?.adminDashboardStats ?? null}
                        loading={stats.loading}
                    />
                </section>

                <section>
                    <Heading
                        text="Artist applications"
                        level={2}
                        variant="section"
                    />
                    <div className="mt-4">
                        <ApplicationsPanel
                            onChanged={stats.refetch}
                            onError={handleError}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
};

export default AdminDashboard;
