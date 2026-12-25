import React from 'react';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { DashboardStats } from '@features/admin/types';
import { ageOf } from '@features/admin/format';

const Card: React.FC<{
    label: string;
    value: React.ReactNode;
    hint?: string;
    highlight?: boolean;
}> = ({ label, value, hint, highlight }) => (
    <div
        className={`rounded-lg border p-4 ${
            highlight
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                : 'border-neutral-200 dark:border-neutral-700'
        }`}
    >
        <Text size="sm" color="muted">
            {label}
        </Text>
        <div className="mt-1 text-2xl font-bold">{value}</div>
        {hint && (
            <Text size="sm" color="muted">
                {hint}
            </Text>
        )}
    </div>
);

export const StatsPanel: React.FC<{
    stats: DashboardStats | null;
    loading: boolean;
}> = ({ stats, loading }) => {
    if (!stats) {
        return (
            <Text color="muted">
                {loading ? 'Loading statistics…' : 'Statistics unavailable.'}
            </Text>
        );
    }
    const max = Math.max(1, ...stats.signupsLast30Days.map((d) => d.count));
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card
                    label="Pending applications"
                    value={stats.pendingApplications}
                    hint={`Oldest waiting: ${ageOf(stats.oldestPendingAppliedAt)}`}
                    highlight={stats.pendingApplications > 0}
                />
                <Card
                    label="Avg. review time"
                    value={
                        stats.avgReviewHours == null
                            ? '—'
                            : `${stats.avgReviewHours}h`
                    }
                />
                <Card
                    label="Total users"
                    value={stats.totalUsers}
                    hint={`${stats.verifiedUsers} verified · ${stats.activeUsers} active`}
                />
                <Card
                    label="New users"
                    value={stats.newUsers7d}
                    hint={`last 7d · ${stats.newUsers30d} in 30d`}
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-700">
                    <Heading
                        text="Applications by status"
                        level={2}
                        variant="section"
                    />
                    <ul className="mt-3 space-y-1">
                        {stats.applicationsByStatus.map((s) => (
                            <li key={s.status} className="flex justify-between">
                                <span className="capitalize">{s.status}</span>
                                <span className="font-semibold">{s.count}</span>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-700">
                    <Heading
                        text="Signups, last 30 days"
                        level={2}
                        variant="section"
                    />
                    <div className="mt-4 flex h-24 items-end gap-1">
                        {stats.signupsLast30Days.length === 0 && (
                            <Text size="sm" color="muted">
                                No signups yet.
                            </Text>
                        )}
                        {stats.signupsLast30Days.map((d) => (
                            <div
                                key={d.date}
                                title={`${d.date}: ${d.count}`}
                                className="flex-1 rounded-t bg-blue-500"
                                style={{
                                    height: `${(d.count / max) * 100}%`,
                                    minHeight: 2,
                                }}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};
