import React, { Suspense } from 'react';
import { useLazyLoadQuery } from 'react-relay/hooks';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import { MyArtistApplicationQuery } from '@graphql/queries/MyArtistApplicationQuery';
import type { MyArtistApplicationQuery as MyArtistApplicationQueryType } from '@graphql/queries/__generated__/MyArtistApplicationQuery.graphql';
import { useSnackbar } from 'notistack';

interface Props {
    user: any;
    applyRoute?: string;
}

const userHasArtistRole = (user: any): boolean => {
    if (!user?.roles || !Array.isArray(user.roles)) return false;
    return user.roles.some(
        (role: any) => role?.name?.toString().toLowerCase() === 'artist'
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

const parseSocialMediaLinks = (links: any): string[] => {
    if (!links) return [];
    if (Array.isArray(links)) return links;
    if (typeof links === 'string') {
        try {
            const parsed = JSON.parse(links);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

const ArtistProfileInner: React.FC<Props> = ({
    user,
    applyRoute = '/apply',
}) => {
    const { enqueueSnackbar } = useSnackbar();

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
                            classname="mb-4 text-lg"
                        />
                        <hr className="mt-2 mb-6 dark:border-neutral-700" />
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Legal Name
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {application.legalName || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Email
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {application.email || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Contact Number
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {application.contactNumber || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Experience (Years)
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {application.experienceYears ?? '—'}
                                </Text>
                            </div>
                        </div>
                    </div>

                    <div>
                        <Heading
                            text="Professional Information"
                            classname="mb-4 text-lg"
                        />
                        <hr className="mt-2 mb-6 dark:border-neutral-700" />
                        <div className="space-y-4">
                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Specialization
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {application.specialization || '—'}
                                </Text>
                            </div>

                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Portfolio Link
                                </Text>
                                <Text classname="text-sm text-neutral-400">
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
                                <Text classname="font-bold dark:text-neutral-100">
                                    Social Media Links
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {socialLinks.length
                                        ? socialLinks.join(', ')
                                        : '—'}
                                </Text>
                            </div>

                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Description
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {application.description || '—'}
                                </Text>
                            </div>
                        </div>
                    </div>

                    <div>
                        <Heading
                            text="Application Timeline"
                            classname="mb-4 text-lg"
                        />
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Applied At
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {formatDate(application.appliedAt)}
                                </Text>
                            </div>

                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Reviewed At
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    {formatDate(application.reviewedAt)}
                                </Text>
                            </div>

                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Status
                                </Text>
                                <Text classname="text-sm font-semibold text-green-600">
                                    {application?.status
                                        ? application.status
                                              .toString()
                                              .toUpperCase()
                                        : '—'}
                                </Text>
                            </div>
                        </div>
                    </div>

                    {application.governmentIdUrl && (
                        <div>
                            <Heading
                                text="Verification Documents"
                                classname="mb-4 text-lg"
                            />
                            <div>
                                <Text classname="font-bold dark:text-neutral-100">
                                    Government ID
                                </Text>
                                <Text classname="text-sm text-neutral-400">
                                    <a
                                        href={application.governmentIdUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-blue-500 hover:underline"
                                    >
                                        View Document
                                    </a>
                                </Text>
                            </div>
                        </div>
                    )}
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
                    <Text classname="dark:text-neutral-100">
                        You have submitted an artist application.
                    </Text>

                    <div>
                        <Text classname="font-bold dark:text-neutral-100">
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
                        <Text classname="text-sm text-neutral-400">
                            Your application is under review. You will be
                            notified once it has been processed.
                        </Text>
                    )}

                    {normalizedStatus === 'rejected' && (
                        <div className="space-y-4">
                            <Text classname="text-sm text-red-600">
                                Unfortunately, your application was not
                                approved. You can submit a new application.
                            </Text>
                            <Button
                                text="Apply Again"
                                onClick={() =>
                                    (window.location.href = applyRoute)
                                }
                                classname="bg-blue-500 text-white hover:bg-blue-600"
                            />
                        </div>
                    )}

                    {normalizedStatus === 'approved' && !hasArtistRole && (
                        <Text classname="text-sm text-neutral-400">
                            Your application has been approved, but your artist
                            role is being set up. Please refresh the page or
                            contact support if this persists.
                        </Text>
                    )}

                    <div className="flex gap-4">
                        <Text classname="text-sm text-neutral-500">
                            Applied on: {formatDate(application.appliedAt)}
                        </Text>
                        {application.reviewedAt && (
                            <Text classname="text-sm text-neutral-500">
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
                <Text classname="dark:text-neutral-100">
                    You haven't created an artist profile yet.
                </Text>
                <Text classname="text-sm text-neutral-400">
                    Apply to become an artist on Spixord and start selling your
                    3D models.
                </Text>
                <Button
                    text="Apply for Artist Role"
                    onClick={() => (window.location.href = applyRoute)}
                    classname="bg-blue-500 text-white hover:bg-blue-600"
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
                    <Text classname="text-neutral-500">
                        Loading artist information...
                    </Text>
                </div>
            }
        >
            <ArtistProfileInner {...props} />
        </Suspense>
    );
};
