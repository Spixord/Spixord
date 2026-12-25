import React, { useEffect, useState } from 'react';
import { Text } from '@components/Text';
import { AdminApiError } from '@features/admin/adminClient';
import { APPLICATIONS_QUERY } from '@features/admin/queries';
import { AdminApplication, ApplicationPage } from '@features/admin/types';
import { ReviewModal } from './ReviewModal';
import { StatusBadge } from './StatusBadge';
import { fmtDate } from '@features/admin/format';
import { useAdminQuery } from '@features/admin/useAdminQuery';

const PAGE_SIZE = 20;
const TABS = [
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: '', label: 'All' },
];

export const ApplicationsPanel: React.FC<{
    onChanged: () => void;
    onError: (e: AdminApiError) => void;
}> = ({ onChanged, onError }) => {
    const [status, setStatus] = useState('pending');
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<AdminApplication | null>(null);

    useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    const { data, error, loading, refetch } = useAdminQuery<{
        adminApplications: ApplicationPage;
    }>(APPLICATIONS_QUERY, {
        status: status || null,
        search: search || null,
        page,
        pageSize: PAGE_SIZE,
    });

    useEffect(() => {
        if (error) onError(error);
    }, [error, onError]);

    const result = data?.adminApplications;
    const totalPages = result
        ? Math.max(1, Math.ceil(result.total / PAGE_SIZE))
        : 1;

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1" role="tablist">
                    {TABS.map((t) => (
                        <button
                            key={t.label}
                            role="tab"
                            aria-selected={status === t.value}
                            onClick={() => {
                                setStatus(t.value);
                                setPage(1);
                            }}
                            className={`rounded-md px-3 py-1.5 text-sm ${
                                status === t.value
                                    ? 'bg-blue-500 text-white'
                                    : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search name or email"
                    maxLength={100}
                    className="w-64 rounded-md border border-neutral-300 bg-transparent px-3 py-1.5 text-sm dark:border-neutral-600"
                />
            </div>

            <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-700">
                <table className="w-full text-left text-sm">
                    <thead className="bg-neutral-50 dark:bg-neutral-800">
                        <tr>
                            <th className="px-4 py-2">Applicant</th>
                            <th className="px-4 py-2">Specialization</th>
                            <th className="px-4 py-2">Exp.</th>
                            <th className="px-4 py-2">Applied</th>
                            <th className="px-4 py-2">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {result?.items.map((a) => (
                            <tr
                                key={a.id}
                                onClick={() => setSelected(a)}
                                className="cursor-pointer border-t border-neutral-200 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
                            >
                                <td className="px-4 py-2">
                                    <div className="font-medium">
                                        {a.legalName}
                                    </div>
                                    <div className="text-xs text-neutral-500">
                                        {a.email}
                                    </div>
                                </td>
                                <td className="px-4 py-2">
                                    {a.specialization}
                                </td>
                                <td className="px-4 py-2">
                                    {a.experienceYears}y
                                </td>
                                <td className="px-4 py-2">
                                    {fmtDate(a.appliedAt)}
                                </td>
                                <td className="px-4 py-2">
                                    <StatusBadge status={a.status} />
                                </td>
                            </tr>
                        ))}
                        {result && result.items.length === 0 && (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="px-4 py-8 text-center"
                                >
                                    <Text color="muted">
                                        No applications found.
                                    </Text>
                                </td>
                            </tr>
                        )}
                        {!result && (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="px-4 py-8 text-center"
                                >
                                    <Text color="muted">
                                        {loading
                                            ? 'Loading…'
                                            : 'Unable to load applications.'}
                                    </Text>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="mt-3 flex items-center justify-between text-sm">
                <Text size="sm" color="muted">
                    {result ? `${result.total} total` : ''}
                </Text>
                <div className="flex items-center gap-2">
                    <button
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        className="rounded-md px-3 py-1 hover:bg-neutral-100 disabled:opacity-40 dark:hover:bg-neutral-800"
                    >
                        Prev
                    </button>
                    <span>
                        {page} / {totalPages}
                    </span>
                    <button
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="rounded-md px-3 py-1 hover:bg-neutral-100 disabled:opacity-40 dark:hover:bg-neutral-800"
                    >
                        Next
                    </button>
                </div>
            </div>

            <ReviewModal
                key={selected?.id ?? 'none'}
                application={selected}
                onClose={() => setSelected(null)}
                onDecided={() => {
                    refetch();
                    onChanged();
                }}
            />
        </div>
    );
};
