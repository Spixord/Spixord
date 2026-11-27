import React from 'react';
import { Link } from 'react-router-dom';
import { Heading } from './Heading';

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
    const previewUrl = asset.previewImage?.downloadUrl
        ? fixUrl(asset.previewImage.downloadUrl)
        : null;

    const tags = (asset.tags ?? []).filter((tag): tag is string =>
        Boolean(tag?.trim())
    );

    const metadata = [
        asset.polyCount != null
            ? `${asset.polyCount.toLocaleString()} polys`
            : null,
        asset.resolution,
        asset.category,
    ].filter(Boolean);

    return (
        <Link
            to={`/store/asset/${asset.assetId}`}
            className={[
                'group block overflow-hidden rounded-card border',
                'border-border bg-card text-card-foreground',
                'shadow-card transition-all duration-200',
                'hover:-translate-y-0.5 hover:border-border-strong',
                'hover:shadow-lg',
                'focus-visible:outline-none',
                'focus-visible:ring-2 focus-visible:ring-ring',
                'focus-visible:ring-offset-2',
                'focus-visible:ring-offset-background',
            ].join(' ')}
        >
            {/* Preview image */}
            <div className="relative aspect-square overflow-hidden bg-surface-muted">
                {previewUrl ? (
                    <img
                        src={previewUrl}
                        alt={`${asset.title} preview`}
                        loading="lazy"
                        className={[
                            'h-full w-full object-cover',
                            'transition-transform duration-300',
                            'group-hover:scale-105',
                        ].join(' ')}
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center">
                        <span
                            className="text-4xl text-muted-foreground opacity-40"
                            aria-hidden="true"
                        >
                            📦
                        </span>
                        <span className="sr-only">
                            No preview image available
                        </span>
                    </div>
                )}

                {/* Price badge */}
                {asset.price != null && (
                    <div className="absolute top-3 right-3">
                        <span
                            className={[
                                'inline-flex items-center rounded-full',
                                'border border-white/20 px-3 py-1',
                                'text-xs font-semibold shadow-sm',
                                asset.price === 0
                                    ? 'bg-success text-white'
                                    : 'bg-surface text-foreground',
                            ].join(' ')}
                        >
                            {asset.price === 0
                                ? 'Free'
                                : `$${asset.price.toLocaleString()}`}
                        </span>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="p-4">
                <Heading
                    text={asset.title}
                    level={3}
                    variant="card"
                    className="mb-2 line-clamp-1"
                />

                {asset.description && (
                    <p className="mb-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {asset.description}
                    </p>
                )}

                {/* Metadata */}
                {metadata.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {metadata.map((item) => (
                            <span
                                key={item}
                                className={[
                                    'rounded-md border border-border',
                                    'bg-surface-muted px-2 py-1',
                                    'text-xs text-muted-foreground',
                                ].join(' ')}
                            >
                                {item}
                            </span>
                        ))}
                    </div>
                )}

                {/* Tags */}
                {tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {tags.slice(0, 3).map((tag) => (
                            <span
                                key={tag}
                                className={[
                                    'rounded-full border border-border',
                                    'bg-brand-lavender-veil/60 px-2.5 py-1',
                                    'text-xs font-medium text-brand-indigo',
                                ].join(' ')}
                            >
                                {tag}
                            </span>
                        ))}

                        {tags.length > 3 && (
                            <span className="px-1 text-xs text-muted-foreground">
                                +{tags.length - 3}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </Link>
    );
};
