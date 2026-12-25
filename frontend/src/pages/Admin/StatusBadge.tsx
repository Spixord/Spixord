import React from 'react';
import { ApplicationStatus } from '@features/admin/types';

const STYLES: Record<ApplicationStatus, string> = {
    pending:
        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
    approved:
        'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

export const StatusBadge: React.FC<{ status: ApplicationStatus }> = ({
    status,
}) => (
    <span
        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${STYLES[status]}`}
    >
        {status}
    </span>
);
