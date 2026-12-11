import React, { useCallback, useEffect, useState } from 'react';
import {
    fetchQuery,
    useFragment,
    useLazyLoadQuery,
    useMutation,
} from 'react-relay';
import { useSnackbar } from 'notistack';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { TextLink } from '@components/TextLink';
import { Button } from '@components/Button';
import { useAuthStore } from '@stores/authStore';
import { AssetCommentsQuery } from '@graphql/queries/AssetCommentsQuery';
import { CreateCommentMutation } from '@graphql/mutations/CreateCommentMutation';
import { DeleteCommentMutation } from '@graphql/mutations/DeleteCommentMutation';
import { ReportCommentMutation } from '@graphql/mutations/ReportCommentMutation';
import { UpdateCommentMutation } from '@graphql/mutations/UpdateCommentMutation';
import { CommentFragment } from '@graphql/fragments/CommentFragment';
import type { AssetCommentsQuery as AssetCommentsQueryType } from '@graphql/queries/__generated__/AssetCommentsQuery.graphql';
import type { CreateCommentMutation as CreateCommentMutationType } from '@graphql/mutations/__generated__/CreateCommentMutation.graphql';
import type { DeleteCommentMutation as DeleteCommentMutationType } from '@graphql/mutations/__generated__/DeleteCommentMutation.graphql';
import type { ReportCommentMutation as ReportCommentMutationType } from '@graphql/mutations/__generated__/ReportCommentMutation.graphql';
import type { UpdateCommentMutation as UpdateCommentMutationType } from '@graphql/mutations/__generated__/UpdateCommentMutation.graphql';
import type { CommentFragment$key } from '@graphql/fragments/__generated__/CommentFragment.graphql';
import environment from '../../../environment';

const PAGE_SIZE = 10;
const textareaClass = 'spx-input h-auto resize-none py-2.5';
const linkButtonClass =
    'text-sm text-muted-foreground transition-colors hover:text-foreground';

const formatDate = (value: string) =>
    new Date(value).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

interface CommentItemProps {
    commentRef: CommentFragment$key;
    onChanged: () => void;
}

const CommentItem: React.FC<CommentItemProps> = ({ commentRef, onChanged }) => {
    const comment = useFragment(CommentFragment, commentRef);
    const user = useAuthStore((state) => state.user);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const { enqueueSnackbar } = useSnackbar();

    const [updateComment] = useMutation<UpdateCommentMutationType>(
        UpdateCommentMutation
    );
    const [deleteComment] = useMutation<DeleteCommentMutationType>(
        DeleteCommentMutation
    );
    const [reportComment] = useMutation<ReportCommentMutationType>(
        ReportCommentMutation
    );

    const [mode, setMode] = useState<'view' | 'edit' | 'report'>('view');
    const [draft, setDraft] = useState('');

    if (comment.status === 'deleted') return null;

    const isOwner = !!user && comment.userId === user.id;
    const name = comment.authorDisplayName || 'Guest';

    const settle = (
        ok: boolean | null | undefined,
        error: string | null | undefined,
        fallback: string,
        onOk?: () => void
    ) => {
        if (ok) {
            onOk?.();
            onChanged();
        } else {
            enqueueSnackbar(error || fallback, { variant: 'error' });
        }
    };

    const onError = (error: Error): void => {
        enqueueSnackbar(error.message, { variant: 'error' });
    };

    const startEdit = () => {
        setDraft(comment.content ?? '');
        setMode('edit');
    };

    const handleUpdate = () =>
        updateComment({
            variables: {
                input: {
                    commentId: comment.commentId,
                    content: draft.trim(),
                },
            },
            onCompleted: (r) =>
                settle(
                    r.updateComment?.success,
                    r.updateComment?.error,
                    'Failed to update comment',
                    () => setMode('view')
                ),
            onError,
        });

    const handleDelete = () => {
        if (!window.confirm('Delete this comment?')) return;
        deleteComment({
            variables: { input: { commentId: comment.commentId } },
            onCompleted: (r) =>
                settle(
                    r.deleteComment?.success,
                    r.deleteComment?.error,
                    'Failed to delete comment'
                ),
            onError,
        });
    };

    const handleReport = () =>
        reportComment({
            variables: {
                input: { commentId: comment.commentId, reason: draft.trim() },
            },
            onCompleted: (r) =>
                settle(
                    r.reportComment?.success,
                    r.reportComment?.error,
                    'Failed to report comment',
                    () => {
                        setMode('view');
                        enqueueSnackbar('Comment reported.', {
                            variant: 'success',
                        });
                    }
                ),
            onError,
        });

    return (
        <li className="spx-card p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div
                        aria-hidden="true"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-sm font-medium text-primary"
                    >
                        {name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <Text weight="medium" size="sm">
                            {name}
                        </Text>
                        <Text size="xs" color="muted">
                            {comment.createdAt && formatDate(comment.createdAt)}
                            {comment.editedAt && ' (edited)'}
                        </Text>
                    </div>
                </div>

                {mode === 'view' && (
                    <div className="flex items-center gap-3">
                        {isOwner && (
                            <>
                                <button
                                    type="button"
                                    onClick={startEdit}
                                    className={linkButtonClass}
                                >
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    className={`${linkButtonClass} hover:text-danger`}
                                >
                                    Delete
                                </button>
                            </>
                        )}
                        {isAuthenticated && !isOwner && (
                            <button
                                type="button"
                                onClick={() => {
                                    setDraft('');
                                    setMode('report');
                                }}
                                className={linkButtonClass}
                            >
                                Report
                            </button>
                        )}
                    </div>
                )}
            </div>

            {mode === 'edit' ? (
                <div className="space-y-3">
                    <textarea
                        aria-label="Edit comment"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        rows={3}
                        maxLength={5000}
                        autoFocus
                        className={textareaClass}
                    />
                    <div className="flex gap-2">
                        <Button
                            text="Save"
                            onClick={handleUpdate}
                            disabled={!draft.trim()}
                        />
                        <button
                            type="button"
                            className="spx-btn spx-btn-ghost"
                            onClick={() => setMode('view')}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            ) : (
                <p className="text-sm whitespace-pre-wrap text-foreground">
                    {comment.content}
                </p>
            )}

            {mode === 'report' && (
                <div className="mt-4 space-y-3 rounded-control border border-warning/40 bg-warning/10 p-4">
                    <Text weight="medium" size="sm">
                        Report this comment
                    </Text>
                    <textarea
                        aria-label="Reason for reporting"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        rows={2}
                        maxLength={500}
                        placeholder="Why are you reporting this comment?"
                        className={textareaClass}
                    />
                    <div className="flex gap-2">
                        <Button text="Submit report" onClick={handleReport} />
                        <button
                            type="button"
                            className="spx-btn spx-btn-ghost"
                            onClick={() => setMode('view')}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </li>
    );
};

const AssetComments: React.FC<{ assetId: string }> = ({ assetId }) => {
    const user = useAuthStore((state) => state.user);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const { enqueueSnackbar } = useSnackbar();

    const variables = { assetId, first: PAGE_SIZE };
    const data = useLazyLoadQuery<AssetCommentsQueryType>(
        AssetCommentsQuery,
        variables,
        { fetchPolicy: 'store-or-network' }
    );
    const [createComment, isPosting] = useMutation<CreateCommentMutationType>(
        CreateCommentMutation
    );
    const [text, setText] = useState('');

    // Refetching writes into the Relay store, so the list updates without suspending
    const refresh = useCallback(() => {
        fetchQuery<AssetCommentsQueryType>(
            environment,
            AssetCommentsQuery,
            { assetId, first: PAGE_SIZE },
            { fetchPolicy: 'network-only' }
        ).subscribe({});
    }, [assetId]);

    // Other viewers' changes arrive over the websocket
    useEffect(() => {
        const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
        const ws = new WebSocket(
            `${protocol}://${window.location.host}/ws/comments/${assetId}/`
        );
        ws.onmessage = refresh;
        return () => ws.close();
    }, [assetId, refresh]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const content = text.trim();
        if (!content || isPosting) return;

        const authorDisplayName =
            `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || 'User';

        createComment({
            variables: { input: { assetId, content, authorDisplayName } },
            onCompleted: (r) => {
                if (r.createComment?.success) {
                    setText('');
                    refresh();
                } else {
                    enqueueSnackbar(
                        r.createComment?.error || 'Failed to post comment',
                        { variant: 'error' }
                    );
                }
            },
            onError: (error) => {
                enqueueSnackbar(error.message, { variant: 'error' });
            },
        });
    };

    const edges = data.assetComments?.edges ?? [];

    return (
        <section className="space-y-6">
            <Heading
                text={`Comments (${edges.length})`}
                level={2}
                variant="subsection"
            />

            {isAuthenticated ? (
                <form onSubmit={handleSubmit} className="space-y-3">
                    <textarea
                        aria-label="Add a comment"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        rows={3}
                        maxLength={5000}
                        placeholder="Share your thoughts about this asset"
                        disabled={isPosting}
                        className={textareaClass}
                    />
                    <div className="flex items-center justify-between">
                        <Text size="xs" color="muted">
                            {text.length}/5000
                        </Text>
                        <Button
                            type="submit"
                            text={isPosting ? 'Posting...' : 'Post comment'}
                            disabled={!text.trim() || isPosting}
                        />
                    </div>
                </form>
            ) : (
                <Text size="sm" color="muted">
                    <TextLink href="/login">Log in</TextLink> to post comments.
                </Text>
            )}

            {edges.length === 0 ? (
                <Text color="muted" align="center" className="py-8">
                    No comments yet. Be the first to share your thoughts.
                </Text>
            ) : (
                <ul className="space-y-4">
                    {edges.map(
                        (edge) =>
                            edge?.node && (
                                <CommentItem
                                    key={edge.cursor}
                                    commentRef={edge.node}
                                    onChanged={refresh}
                                />
                            )
                    )}
                </ul>
            )}
        </section>
    );
};

export default AssetComments;
