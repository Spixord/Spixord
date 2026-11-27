import React, { useState } from 'react';
import { useLazyLoadQuery } from 'react-relay';
import { Heading } from '@components/Heading';
import Filter from '@assets/svg/filter';
import Sidebar from '@components/Sidebar';
import { MarketLandingQuery } from '@graphql/queries/MarketLandingQuery';
import type { MarketLandingQuery as MarketLandingQueryType } from '@graphql/queries/__generated__/MarketLandingQuery.graphql';
import { AssetCard } from '@components/AssetCard';

interface ModelsPageProps {
    assetType: string;
}

export const ModelsPage: React.FC<ModelsPageProps> = ({ assetType }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const closeSidebar = () => {
        setIsSidebarOpen(false);
    };

    // Fetch published assets for this type
    const data = useLazyLoadQuery<MarketLandingQueryType>(
        MarketLandingQuery,
        { assetType },
        { fetchPolicy: 'store-or-network' }
    );

    const assets =
        data.assetsByType?.filter((asset) => asset?.isPublished) || [];

    const fixUrl = (url: string) =>
        url.replace('://localstack:4566', '://127.0.0.1:4566');

    return (
        <>
            <div
                className={'mt-8 flex w-full items-center justify-between px-8'}
            >
                <Heading
                    text={`Results (${assets.length})`}
                    level={2}
                    variant={'section'}
                />
                <div
                    className={
                        'group flex cursor-pointer items-center justify-center gap-2 border border-neutral-300 text-sm ' +
                        'rounded-full px-4 py-2 transition-all duration-200 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:text-neutral-950'
                    }
                    onClick={toggleSidebar}
                >
                    <Filter
                        classname={
                            'h-6 w-6 transition-all duration-200 dark:fill-neutral-200 dark:group-hover:fill-neutral-950'
                        }
                    />
                    Filter
                </div>
            </div>

            {/* Assets Grid */}
            <div className="mt-8 w-full px-8">
                {assets.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {assets.map((asset) => {
                            if (!asset) return null;
                            return (
                                <AssetCard
                                    key={asset.assetId}
                                    asset={{
                                        ...asset,
                                        tags: asset.tags
                                            ? asset.tags.filter(
                                                  (tag): tag is string =>
                                                      tag !== undefined &&
                                                      tag !== null &&
                                                      typeof tag === 'string'
                                              )
                                            : asset.tags,
                                    }}
                                    fixUrl={fixUrl}
                                />
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="mb-4 text-6xl opacity-20">📦</div>
                        <Heading
                            text="No Models Found"
                            classname="mb-2 text-2xl text-neutral-600 dark:text-neutral-400"
                        />
                        <p className="text-neutral-500 dark:text-neutral-500">
                            There are no published models available at the
                            moment.
                        </p>
                    </div>
                )}
            </div>

            <Sidebar isOpen={isSidebarOpen} closeSidebar={closeSidebar} />
        </>
    );
};
