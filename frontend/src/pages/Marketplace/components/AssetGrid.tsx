import React, { useState } from 'react';
import { useLazyLoadQuery } from 'react-relay';
import { Heading } from '@components/Heading';
import Filter from '@assets/svg/filter';
import Sidebar from '@components/Sidebar';
import { MarketLandingQuery } from '@graphql/queries/MarketLandingQuery';
import type { MarketLandingQuery as MarketLandingQueryType } from '@graphql/queries/__generated__/MarketLandingQuery.graphql';
import { AssetCard } from '@components/AssetCard';
import { Text } from '@components/Text';

interface AssetGridProps {
    assetType: string;
    title: string;
    noun: string; // e.g. "models", used in the empty-state sentence
}

const fixUrl = (url: string) =>
    url.replace('://localstack:4566', '://127.0.0.1:4566');

const GRID_CLASS =
    'grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

export const AssetGridSkeleton: React.FC = () => (
    <div
        role="status"
        aria-label="Loading assets"
        className="w-full animate-pulse px-4 motion-reduce:animate-none sm:px-6 lg:px-8"
    >
        <div className="mt-8 flex items-center justify-between">
            <div className="h-8 w-32 rounded bg-surface-muted" />
            <div className="h-10 w-24 rounded-full bg-surface-muted" />
        </div>
        <div className={`mt-8 ${GRID_CLASS}`}>
            {Array.from({ length: 8 }, (_, i) => (
                <div
                    key={i}
                    className="overflow-hidden rounded-xl border border-border"
                >
                    <div className="aspect-4/3 bg-surface-muted" />
                    <div className="space-y-3 p-4">
                        <div className="h-4 w-3/4 rounded bg-surface-muted" />
                        <div className="h-3 w-1/2 rounded bg-surface-muted" />
                    </div>
                </div>
            ))}
        </div>
    </div>
);

export const AssetGrid: React.FC<AssetGridProps> = ({
    assetType,
    title,
    noun,
}) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const data = useLazyLoadQuery<MarketLandingQueryType>(
        MarketLandingQuery,
        { assetType },
        { fetchPolicy: 'store-or-network' }
    );

    const assets =
        data.assetsByType?.filter((asset) => asset?.isPublished) || [];

    return (
        <>
            <div className="mt-8 flex w-full items-center justify-between px-4 sm:px-6 lg:px-8">
                <Heading
                    text={`${assets.length} ${assets.length === 1 ? 'Result' : 'Results'}`}
                    level={2}
                    variant={'section'}
                />
                <button
                    type="button"
                    onClick={() => setIsSidebarOpen((open) => !open)}
                    aria-label="Open filters"
                    className="group inline-flex items-center justify-center gap-2 rounded-full border border-border bg-surface-raised px-4 py-2 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                    <Filter
                        classname="
                            h-5 w-5 fill-current text-muted-foreground
                            transition-colors duration-200
                            group-hover:text-foreground
                        "
                    />
                    Filter
                </button>
            </div>

            <div className="mt-8 w-full px-4 sm:px-6 lg:px-8">
                {assets.length > 0 ? (
                    <div className={GRID_CLASS}>
                        {assets.map((asset) =>
                            asset ? (
                                <AssetCard
                                    key={asset.assetId}
                                    asset={{
                                        ...asset,
                                        tags: asset.tags?.filter(
                                            (tag): tag is string =>
                                                typeof tag === 'string'
                                        ),
                                    }}
                                    fixUrl={fixUrl}
                                />
                            ) : null
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <Heading
                            text={`No ${title} Found`}
                            level={2}
                            variant="section"
                            className="mb-2"
                        />
                        <Text color="muted" size="sm" align="center">
                            There are no published {noun} available at the
                            moment.
                        </Text>
                    </div>
                )}
            </div>

            <Sidebar
                isOpen={isSidebarOpen}
                closeSidebar={() => setIsSidebarOpen(false)}
            />
        </>
    );
};
