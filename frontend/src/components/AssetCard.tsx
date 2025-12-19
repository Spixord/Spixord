import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heading } from './Heading';
import PreviewModal from '@components/PreviewModal';

interface AssetCardProps {
    asset: {
        assetId: string;
        title: string;
        description?: string | null;
        price?: number | null;
        polyCount?: number | null;
        resolution?: string | null;
        category?: string | null;
        tags?: readonly (string | null)[] | null;
        previewImage?: {
            downloadUrl?: string | null;
        } | null;
        mainModelFile?: {
            downloadUrl?: string | null;
        } | null;
    };
    fixUrl: (url: string) => string;
}

export const AssetCard: React.FC<AssetCardProps> = ({ asset, fixUrl }) => {
    const navigate = useNavigate();
    const [showPreview, setShowPreview] = useState(false);
    const [currentModelUrl, setCurrentModelUrl] = useState<string | null>(null);

    const previewUrl = asset.previewImage?.downloadUrl
        ? fixUrl(asset.previewImage.downloadUrl)
        : null;

    const handleCardClick = () => {
        navigate(`/store/asset/${asset.assetId}`);
    };

    const handlePreview = (e: React.MouseEvent) => {
        e.stopPropagation();
        const modelUrlRaw = asset.mainModelFile?.downloadUrl;
        if (modelUrlRaw) {
            const url = fixUrl(modelUrlRaw);
            setCurrentModelUrl(url);
            setShowPreview(true);
        }
    };

    return (
        <>
            <div
                className="group cursor-pointer overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm transition-all duration-200 hover:border-neutral-300 hover:shadow-lg dark:border-neutral-700 dark:bg-neutral-800 dark:hover:border-neutral-600"
                onClick={handleCardClick}
            >
                {/* Preview Image */}
                <div className="relative aspect-square overflow-hidden bg-neutral-100 dark:bg-neutral-700">
                    {previewUrl ? (
                        <img
                            src={previewUrl}
                            alt={asset.title}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-150"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center">
                            <div className="text-4xl opacity-30">📦</div>
                        </div>
                    )}

                    {/* Preview Button Overlay
                    {asset.mainModelFile?.downloadUrl && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                            <button
                                onClick={handlePreview}
                                className="rounded-full bg-white/20 backdrop-blur-sm px-4 py-2 text-sm text-white hover:bg-white/30 transition-colors"
                            >
                                Preview 3D
                            </button>
                        </div>
                    )} */}

                    {/* Price Badge */}
                    {asset.price !== null && asset.price !== undefined && (
                        <div className="absolute top-3 right-3">
                            <span className="rounded-full bg-green-600 px-3 py-1 text-xs font-semibold text-white">
                                {asset.price === 0 ? 'Free' : `$${asset.price}`}
                            </span>
                        </div>
                    )}
                </div>

                {/* Content */}
                <div className="p-4">
                    <Heading
                        text={asset.title}
                        classname="mb-2 line-clamp-1 text-lg font-semibold text-neutral-900 dark:text-neutral-100"
                    />

                    {asset.description && (
                        <p className="mb-3 line-clamp-2 text-sm text-neutral-600 dark:text-neutral-400">
                            {asset.description}
                        </p>
                    )}

                    {/* Metadata */}
                    <div className="flex flex-wrap gap-2 text-xs text-neutral-500 dark:text-neutral-500">
                        {asset.polyCount && (
                            <span className="rounded bg-neutral-100 px-2 py-1 dark:bg-neutral-700">
                                {asset.polyCount.toLocaleString()} polys
                            </span>
                        )}
                        {asset.resolution && (
                            <span className="rounded bg-neutral-100 px-2 py-1 dark:bg-neutral-700">
                                {asset.resolution}
                            </span>
                        )}
                        {asset.category && (
                            <span className="rounded bg-neutral-100 px-2 py-1 dark:bg-neutral-700">
                                {asset.category}
                            </span>
                        )}
                    </div>

                    {/* Tags */}
                    {asset.tags && asset.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                            {asset.tags.slice(0, 3).map(
                                (tag, index) =>
                                    tag && (
                                        <span
                                            key={index}
                                            className="rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                        >
                                            {tag}
                                        </span>
                                    )
                            )}
                            {asset.tags.length > 3 && (
                                <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs text-neutral-600 dark:bg-neutral-700 dark:text-neutral-400">
                                    +{asset.tags.length - 3}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Preview Modal
            {showPreview && currentModelUrl && (
                <PreviewModal
                    modelUrl={currentModelUrl}
                    onClose={() => {
                        setShowPreview(false);
                        setCurrentModelUrl(null);
                    }}
                />
            )} */}
        </>
    );
};
