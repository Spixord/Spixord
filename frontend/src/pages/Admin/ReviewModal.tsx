import React, { useState } from 'react';
import { useSnackbar } from 'notistack';
import Modal from '@components/Modal';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { AdminApiError, adminGraphQL } from '@features/admin/adminClient';
import { DECIDE_MUTATION, GOV_ID_LINK_MUTATION } from '@features/admin/queries';
import { AdminApplication } from '@features/admin/types';
import { StatusBadge } from './StatusBadge';
import { fmtDate } from '@features/admin/format';

interface Props {
    application: AdminApplication | null;
    onClose: () => void;
    onDecided: () => void;
}

type Busy = 'approve' | 'reject' | 'id' | null;

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({
    label,
    children,
}) => (
    <div className="grid grid-cols-3 gap-2 py-1">
        <Text weight="bold" size="sm">
            {label}
        </Text>
        <div className="col-span-2 text-sm break-words">{children}</div>
    </div>
);

export const ReviewModal: React.FC<Props> = ({
    application,
    onClose,
    onDecided,
}) => {
    const { enqueueSnackbar } = useSnackbar();
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState<Busy>(null);
    const [error, setError] = useState<string | null>(null);
    const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

    if (!application) return null;
    const isPending = application.status === 'pending';
    const idAvailable = application.status !== 'rejected'; // rejected IDs are purged

    const decide = async (decision: 'APPROVED' | 'REJECTED') => {
        if (decision === 'REJECTED' && !note.trim()) {
            setError('Please add a note explaining the rejection.');
            return;
        }
        setBusy(decision === 'APPROVED' ? 'approve' : 'reject');
        setError(null);
        try {
            await adminGraphQL(DECIDE_MUTATION, {
                applicationId: application.id,
                decision,
                note: note.trim() || null,
            });
            enqueueSnackbar(
                decision === 'APPROVED'
                    ? 'Application approved'
                    : 'Application rejected',
                { variant: 'success' }
            );
            onDecided();
            onClose();
        } catch (e) {
            setError(
                e instanceof AdminApiError ? e.message : 'Something went wrong'
            );
            onDecided(); // e.g. "already decided": refresh so the list is correct
        } finally {
            setBusy(null);
        }
    };

    const viewId = async () => {
        setBusy('id');
        setError(null);
        // open synchronously so popup blockers allow it
        const win = window.open('about:blank', '_blank');
        try {
            const d = await adminGraphQL<{
                requestGovernmentIdLink: { url: string };
            }>(GOV_ID_LINK_MUTATION, { applicationId: application.id });
            const url = d.requestGovernmentIdLink.url;
            if (win) {
                win.opener = null;
                win.location.href = url;
            } else {
                setFallbackUrl(url);
            }
        } catch (e) {
            win?.close();
            setError(
                e instanceof AdminApiError
                    ? e.message
                    : 'Could not load document'
            );
        } finally {
            setBusy(null);
        }
    };

    return (
        <Modal
            isOpen
            onClose={busy ? () => {} : onClose}
            size="md"
            ariaLabel="Review artist application"
            backgroundClass="bg-white dark:bg-neutral-900"
        >
            <div className="max-h-[80vh] overflow-y-auto p-4">
                <div className="flex items-center justify-between">
                    <Heading
                        text="Artist application"
                        level={2}
                        variant="section"
                    />
                    <StatusBadge status={application.status} />
                </div>
                <hr className="my-3 dark:border-neutral-700" />

                <Row label="Legal name">{application.legalName}</Row>
                <Row label="Email">{application.email}</Row>
                <Row label="Specialization">{application.specialization}</Row>
                <Row label="Experience">{application.experienceYears} yrs</Row>
                <Row label="Applied">{fmtDate(application.appliedAt)}</Row>
                {application.reviewedAt && (
                    <Row label="Reviewed">
                        {fmtDate(application.reviewedAt)}
                    </Row>
                )}

                {idAvailable && (
                    <div className="mt-4">
                        <button
                            type="button"
                            onClick={viewId}
                            disabled={busy !== null}
                            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-600 dark:hover:bg-neutral-800"
                        >
                            {busy === 'id'
                                ? 'Preparing…'
                                : 'View government ID'}
                        </button>
                        <Text size="sm" color="muted" className="mt-1">
                            Opens a link that expires in 5 minutes. Each view is
                            audited.
                        </Text>
                        {fallbackUrl && (
                            <a
                                href={fallbackUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-500 hover:underline"
                            >
                                Popup blocked: click to open document
                            </a>
                        )}
                    </div>
                )}

                {isPending && (
                    <div className="mt-4">
                        <label
                            htmlFor="review-note"
                            className="text-sm font-bold"
                        >
                            Note (required for rejection)
                        </label>
                        <textarea
                            id="review-note"
                            value={note}
                            maxLength={1000}
                            onChange={(e) => setNote(e.target.value)}
                            rows={3}
                            className="mt-1 w-full rounded-md border border-neutral-300 bg-transparent p-2 text-sm dark:border-neutral-600"
                        />
                        <Text size="sm" color="muted">
                            Rejecting permanently deletes the uploaded ID
                            document.
                        </Text>
                    </div>
                )}

                {error && (
                    <p role="alert" className="mt-3 text-sm text-red-500">
                        {error}
                    </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={busy !== null}
                        className="rounded-md px-4 py-2 text-sm hover:bg-neutral-100 disabled:opacity-50 dark:hover:bg-neutral-800"
                    >
                        Close
                    </button>
                    {isPending && (
                        <>
                            <button
                                type="button"
                                onClick={() => decide('REJECTED')}
                                disabled={busy !== null}
                                className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {busy === 'reject' ? 'Rejecting…' : 'Reject'}
                            </button>
                            <button
                                type="button"
                                onClick={() => decide('APPROVED')}
                                disabled={busy !== null}
                                className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                            >
                                {busy === 'approve' ? 'Approving…' : 'Approve'}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </Modal>
    );
};
