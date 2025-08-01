import React, { useState } from 'react';
import { useLazyLoadQuery } from 'react-relay';
import { Heading } from '../../../components/Heading';
import Filter from '../../../assets/svg/filter';
import Sidebar from '../../../components/Sidebar';
import { MarketLandingQuery } from '@graphql/queries/MarketLandingQuery';
import type { MarketLandingQuery as MarketLandingQueryType } from '@graphql/queries/__generated__/MarketLandingQuery.graphql';
import { AssetCard } from '@components/AssetCard';

interface TexturesPageProps {
    assetType: string;
}

export const TexturesPage: React.FC<TexturesPageProps> = ({ assetType }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const closeSidebar = () => {
        setIsSidebarOpen(false);
    };

    const data = useLazyLoadQuery<MarketLandingQueryType>(
        MarketLandingQuery,
        { assetType },
        { fetchPolicy: 'store-or-network' }
    );

    const assets = data.assetsByType?.filter(asset => asset?.isPublished) || [];

    const fixUrl = (url: string) =>
        url.replace('://localstack:4566', '://127.0.0.1:4566');

    return (
        <>
            <div className="w-full sm:px-14 px-8 mt-8 flex justify-between items-center">
                <Heading
                    classname={'text-xl dark:text-neutral-300'}
                    text={`Results (${assets.length})`}
                />
                <div
                    className={
                        'group flex justify-center items-center gap-2 text-sm cursor-pointer border border-neutral-300 ' +
                        'rounded-full px-4 py-2 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:text-neutral-950 transition-all duration-200'
                    }
                    onClick={toggleSidebar}
                >
                    <Filter
                        classname={
                            'w-6 h-6 dark:fill-neutral-200 dark:group-hover:fill-neutral-950 transition-all duration-200'
                        }
                    />
                    Filter
                </div>
            </div>

            <div className="w-full px-8 sm:px-14 mt-8">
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
                                                                        ? asset.tags.filter((tag): tag is string | null => tag !== undefined)
                                                                        : asset.tags
                                                                }}
                                                                fixUrl={fixUrl}
                                                            />
                                                        );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="text-6xl mb-4 opacity-20">🎨</div>
                        <Heading
                            text="No Textures Found"
                            classname="text-2xl text-neutral-600 dark:text-neutral-400 mb-2"
                        />
                        <p className="text-neutral-500 dark:text-neutral-500">
                            There are no published textures available at the moment.
                        </p>
                    </div>
                )}
            </div>

            <Sidebar isOpen={isSidebarOpen} closeSidebar={closeSidebar} />
        </>
    );
};