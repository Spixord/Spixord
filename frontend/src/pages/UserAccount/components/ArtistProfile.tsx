import React, { Suspense } from 'react';
import { useLazyLoadQuery } from 'react-relay/hooks';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { MyArtistApplicationQuery } from '@graphql/queries/MyArtistApplicationQuery';
import type { MyArtistApplicationQuery as MyArtistApplicationQueryType } from '@graphql/queries/__generated__/MyArtistApplicationQuery.graphql';
import { User, Role } from '@shared-types/user';

interface Props {
    user: User;
    applyRoute?: string;
}

const userHasArtistRole = (user: User): boolean => {
    if (!user?.roles || !Array.isArray(user.roles)) return false;
    return user.roles.some(
        (role: Role) => role?.name?.toString().toLowerCase() === 'artist'
    );
};

const formatDate = (date: string | Date | null): string => {
    if (!date) return '—';
    try {
        const d = new Date(date);
        return `${d.toLocaleDateString()} ${d.toLocaleTimeString()}`;
    } catch {
        return '—';
    }
};

const parseSocialMediaLinks = (links: unknown): string[] => {
    if (Array.isArray(links)) {
        return links.filter((link): link is string => typeof link === 'string');
    }

    if (typeof links !== 'string') return [];

    try {
        const parsed: unknown = JSON.parse(links);

        return Array.isArray(parsed)
            ? parsed.filter((link): link is string => typeof link === 'string')
            : [];
    } catch {
        return [];
    }
};

const ArtistProfileInner: React.FC<Props> = ({
    user,
    applyRoute = '/apply',
}) => {
    // Do not wrap useLazyLoadQuery in try/catch. Let Suspense handle Promises and Relay errors.
    const data = useLazyLoadQuery<MyArtistApplicationQueryType>(
        MyArtistApplicationQuery,
        {},
        { fetchPolicy: 'network-only' }
    );

    const application = data?.myArtistApplication ?? null;
    const hasArtistRole = userHasArtistRole(user);

    const normalizedStatus =
        application?.status?.toString().toLowerCase() ?? null;
    const isApproved = normalizedStatus === 'approved';

    const socialLinks = parseSocialMediaLinks(application?.socialMediaLinks);

    // Minimal debug logs
    console.debug('ArtistProfile', {
        userId: user?.id,
        hasArtistRole,
        applicationStatus: application?.status,
    });

    if (isApproved && hasArtistRole && application) {
        return (
            <div className="max-h-[calc(100vh-160px)] overflow-y-auto px-12 py-8">
                <Heading text="Artist Profile" />
                <hr className="mt-2 mb-6 dark:border-neutral-700" />

                <div className="space-y-6">
                    <div>
                        <Heading
                            text="Basic Information"
                            className="mb-4"
                            level={2}
                            variant="section"
                        />
                        <hr className="mt-2 mb-6 dark:border-neutral-700" />
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <Text weight="bold">Legal Name</Text>
                                <Text size="sm" color="muted">
                                    {application.legalName || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Email</Text>
                                <Text size="sm" color="muted">
                                    {application.email || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Contact Number</Text>
                                <Text size="sm" color="muted">
                                    {application.contactNumber || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Experience (Years)</Text>
                                <Text size="sm" color="muted">
                                    {application.experienceYears ?? '—'}
                                </Text>
                            </div>
                        </div>
                    </div>

                    <div>
                        <Heading
                            text="Professional Information"
                            className="mb-4"
                            level={2}
                            variant="section"
                        />
                        <hr className="mt-2 mb-6 dark:border-neutral-700" />
                        <div className="space-y-4">
                            <div>
                                <Text weight="bold">Specialization</Text>
                                <Text size="sm" color="muted">
                                    {application.specialization || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Portfolio Link</Text>
                                <Text size="sm" color="muted">
                                    {application.portfolioLink ? (
                                        <a
                                            href={application.portfolioLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-blue-500 hover:underline"
                                        >
                                            {application.portfolioLink}
                                        </a>
                                    ) : (
                                        '—'
                                    )}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Social Media Links</Text>
                                <Text size="sm" color="muted">
                                    {socialLinks.length
                                        ? socialLinks.join(', ')
                                        : '—'}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Description</Text>
                                <Text size="sm" color="muted">
                                    {application.description || '—'}
                                </Text>
                            </div>
                        </div>
                    </div>

                    <div>
                        <Heading text="Application Timeline" className="mb-4" />
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <Text weight="bold">Applied At</Text>
                                <Text size="sm" color="muted">
                                    {formatDate(application.appliedAt)}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Reviewed At</Text>
                                <Text size="sm" color="muted">
                                    {formatDate(application.reviewedAt)}
                                </Text>
                            </div>

                            <div>
                                <Text weight="bold">Status</Text>
                                <Text size="sm" color="muted">
                                    {application?.status
                                        ? application.status
                                              .toString()
                                              .toUpperCase()
                                        : '—'}
                                </Text>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (application) {
        const statusColors: Record<string, string> = {
            pending: 'text-yellow-600',
            approved: 'text-green-600',
            rejected: 'text-red-600',
        };

        const statusColor =
            statusColors[normalizedStatus ?? ''] || 'text-gray-600';

        return (
            <div className="max-h-[calc(100vh-160px)] overflow-y-auto px-12 py-8">
                <Heading text="Artist Profile" />
                <hr className="mt-2 mb-6 dark:border-neutral-700" />

                <div className="space-y-4">
                    <Text>You have submitted an artist application.</Text>

                    <div>
                        <Text weight="bold">
                            Current Status:{' '}
                            <span className={`font-bold ${statusColor}`}>
                                {application?.status
                                    ? application.status
                                          .toString()
                                          .toUpperCase()
                                    : '—'}
                            </span>
                        </Text>
                    </div>

                    {normalizedStatus === 'pending' && (
                        <Text size="sm" color="muted">
                            Your application is under review. You will be
                            notified once it has been processed.
                        </Text>
                    )}

                    {normalizedStatus === 'rejected' && (
                        <div className="space-y-4">
                            <Text weight="bold" color="danger">
                                Unfortunately, your application was not
                                approved. You can submit a new application.
                            </Text>
                            <Button
                                text="Apply Again"
                                onClick={() =>
                                    (window.location.href = applyRoute)
                                }
                                className="bg-blue-500 text-white hover:bg-blue-600"
                            />
                        </div>
                    )}

                    {normalizedStatus === 'approved' && !hasArtistRole && (
                        <Text size="sm" color="muted">
                            Your application has been approved, but your artist
                            role is being set up. Please refresh the page or
                            contact support if this persists.
                        </Text>
                    )}

                    <div className="flex gap-4">
                        <Text size="sm" color="muted">
                            Applied on: {formatDate(application.appliedAt)}
                        </Text>
                        {application.reviewedAt && (
                            <Text size="sm" color="muted">
                                Reviewed on:{' '}
                                {formatDate(application.reviewedAt)}
                            </Text>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-h-[calc(100vh-160px)] overflow-y-auto px-12 py-8">
            <Heading text="Artist Profile" />
            <hr className="mt-2 mb-6 dark:border-neutral-700" />

            <div className="space-y-4">
                <Text>You haven&#39;t created an artist profile yet.</Text>
                <Text size="sm" color="muted">
                    Apply to become an artist on Spixord and start selling your
                    3D models.
                </Text>
                <Button
                    text="Apply for Artist Role"
                    onClick={() => (window.location.href = applyRoute)}
                    className="bg-blue-500 text-white hover:bg-blue-600"
                />
            </div>
        </div>
    );
};

export const ArtistProfile: React.FC<Props> = (props) => {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center p-8">
                    <Text color="muted">Loading artist information...</Text>
                </div>
            }
        >
            <ArtistProfileInner {...props} />
        </Suspense>
    );
};
