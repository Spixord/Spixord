import React, { Suspense, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useLazyLoadQuery } from 'react-relay';
import { useSnackbar } from 'notistack';
import { AssetDetailQuery } from '@graphql/queries/AssetDetailQuery';
import type { AssetDetailQuery as AssetDetailQueryType } from '@graphql/queries/__generated__/AssetDetailQuery.graphql';
import { useDeleteAsset } from '@graphql/mutations/DeleteAssetMutation';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { Button } from '@components/Button';
import Badge from '@components/Badge';
import BackButton from '@components/BackButton';
import { Tab } from '@components/Tab';
import ModelViewer from './components/ModelViewer';
import AssetComments from './components/AssetComments';
import { PluginDownload } from '@pages/Marketplace/components/PluginDownload';
import { MegaMenu } from '@layouts/MegaMenu';

type TabKey = 'details' | 'files' | 'comments';

const fixUrl = (url: string) =>
    url.replace('://localstack:4566', '://127.0.0.1:4566');

const AssetDetailScreen: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();
    const deleteAsset = useDeleteAsset();

    const [activeTab, setActiveTab] = useState<TabKey>('details');
    const [show3D, setShow3D] = useState(true);

    const data = useLazyLoadQuery<AssetDetailQueryType>(
        AssetDetailQuery,
        { id: id! },
        { fetchPolicy: 'store-or-network' }
    );

    const asset = data.asset;

    if (!asset) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
                <Heading text="Asset not found" level={1} variant="section" />
                <Text color="muted">
                    It may have been removed or is not published yet.
                </Text>
                <Button text="Go back" onClick={() => navigate(-1)} />
            </div>
        );
    }

    const isStudio = pathname.startsWith('/studio/');
    const isStore = pathname.startsWith('/store/');

    const modelUrl = asset.mainModelFile?.downloadUrl
        ? fixUrl(asset.mainModelFile.downloadUrl)
        : null;
    const previewUrl = asset.previewImage?.downloadUrl
        ? fixUrl(asset.previewImage.downloadUrl)
        : null;

    const files = (asset.files ?? []).filter(
        (f): f is NonNullable<typeof f> => f != null
    );
    const tags = (asset.tags ?? []).filter(
        (t): t is string => typeof t === 'string'
    );
    const price = asset.price ? `$${asset.price}` : 'Free';

    const specs = (
        [
            ['Format', asset.format],
            ['Polygon count', asset.polyCount?.toLocaleString()],
            ['Texture type', asset.textureType],
            ['Environment', asset.environmentType],
            ['Dynamic range', asset.dynamicRange],
            ['Rig type', asset.rigType],
            ['Bone count', asset.boneCount],
            ['UV mapping', asset.uvStatus],
            ['Category', asset.category],
            ['Price', price],
            ['Total files', asset.totalFiles],
            [
                'Uploaded',
                asset.uploadedAt
                    ? new Date(asset.uploadedAt).toLocaleDateString(undefined, {
                          dateStyle: 'medium',
                      })
                    : null,
            ],
        ] as [string, React.ReactNode][]
    ).filter(([, value]) => value != null && value !== '');

    const tabs: { key: TabKey; label: string }[] = [
        { key: 'details', label: 'Details' },
        ...(isStudio ? [{ key: 'files' as const, label: 'Files' }] : []),
        { key: 'comments', label: 'Comments' },
    ];

    const handleDelete = () => {
        if (!window.confirm('Delete this asset? This cannot be undone.')) {
            return;
        }
        deleteAsset(id!, {
            onSuccess: () => navigate('/studio'),
            onError: (err) =>
                enqueueSnackbar(`Delete failed: ${err.message}`, {
                    variant: 'error',
                }),
        });
    };

    // Cart and checkout are not implemented yet
    const comingSoon = () =>
        enqueueSnackbar('Checkout is coming soon.', { variant: 'info' });

    return (
        <div>
            <MegaMenu />
            <div className="mx-auto w-full max-w-7xl px-6 py-8">
                <BackButton onClick={() => navigate(-1)} baseClass="-ml-4" />

                <div className="grid items-start gap-10 lg:grid-cols-2">
                    {/* Preview */}
                    <div className="spx-card relative aspect-square overflow-hidden bg-surface-muted">
                        {modelUrl && show3D ? (
                            <ModelViewer modelUrl={modelUrl} />
                        ) : previewUrl ? (
                            <img
                                src={previewUrl}
                                alt={`${asset.title} preview`}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center">
                                <Text color="muted">No preview available</Text>
                            </div>
                        )}

                        {modelUrl && previewUrl && (
                            <button
                                type="button"
                                onClick={() => setShow3D((v) => !v)}
                                className="absolute top-3 right-3 z-20 rounded-control border border-border bg-surface-raised px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-muted"
                            >
                                {show3D ? 'View image' : 'View 3D'}
                            </button>
                        )}
                    </div>

                    {/* Summary */}
                    <div className="space-y-6">
                        <div>
                            {isStudio && asset.status && (
                                <Badge
                                    isBordered
                                    variant={
                                        asset.status === 'published'
                                            ? 'success'
                                            : 'info'
                                    }
                                    text={
                                        asset.status.charAt(0).toUpperCase() +
                                        asset.status.slice(1)
                                    }
                                    className="mb-3 w-fit text-xs"
                                />
                            )}
                            <Heading
                                text={asset.title}
                                level={1}
                                variant="page"
                                className="mb-3"
                            />
                            <Text color="muted">
                                {asset.description ||
                                    'No description available for this asset.'}
                            </Text>
                        </div>

                        <Text size="3xl" weight="bold">
                            {price}
                        </Text>

                        {tags.length > 0 && (
                            <ul className="flex flex-wrap gap-2">
                                {tags.map((tag) => (
                                    <li
                                        key={tag}
                                        className="rounded-full border border-border bg-surface-muted px-3 py-1 text-sm text-foreground"
                                    >
                                        {tag.trim()}
                                    </li>
                                ))}
                            </ul>
                        )}

                        {/* Tabs */}
                        <div
                            role="tablist"
                            className="mt-10 mb-6 flex overflow-x-auto border-b border-border"
                        >
                            {tabs.map(({ key, label }) => (
                                <Tab
                                    key={key}
                                    text={label}
                                    isActive={activeTab === key}
                                    onClick={() => setActiveTab(key)}
                                />
                            ))}
                        </div>

                        <div role="tabpanel">
                            {activeTab === 'details' && (
                                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {specs.map(([label, value]) => (
                                        <div
                                            key={label}
                                            className="spx-card p-4"
                                        >
                                            <dt className="text-sm text-muted-foreground">
                                                {label}
                                            </dt>
                                            <dd className="mt-1 font-semibold text-foreground">
                                                {value}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            )}

                            {activeTab === 'files' && isStudio && (
                                <ul className="space-y-3">
                                    {files.length === 0 && (
                                        <Text color="muted" align="center">
                                            No files available.
                                        </Text>
                                    )}
                                    {files.map((file) => (
                                        <li key={file.fileId}>
                                            <a
                                                href={
                                                    file.downloadUrl
                                                        ? fixUrl(
                                                              file.downloadUrl
                                                          )
                                                        : undefined
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="spx-card flex items-center justify-between gap-4 p-4 transition-colors hover:border-border-strong hover:bg-surface-muted"
                                            >
                                                <span className="min-w-0 truncate font-medium text-foreground">
                                                    {file.name}
                                                </span>
                                                <span className="shrink-0 rounded-full border border-border bg-surface-muted px-3 py-0.5 text-xs text-muted-foreground capitalize">
                                                    {file.fileType}
                                                </span>
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {activeTab === 'comments' && (
                                <Suspense
                                    fallback={
                                        <Text color="muted">
                                            Loading comments...
                                        </Text>
                                    }
                                >
                                    <AssetComments assetId={asset.assetId} />
                                </Suspense>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-3">
                            {isStudio && (
                                <>
                                    <Button
                                        text="View analytics"
                                        onClick={() =>
                                            navigate(
                                                `/analytics/${asset.assetId}`
                                            )
                                        }
                                    />
                                    <button
                                        type="button"
                                        onClick={handleDelete}
                                        className="spx-btn border border-danger text-danger hover:bg-danger/10"
                                    >
                                        Delete asset
                                    </button>
                                </>
                            )}
                            {isStore && (
                                <>
                                    <PluginDownload
                                        assetId={id!}
                                        fallback={
                                            <>
                                                <Button
                                                    text="Add to cart"
                                                    onClick={comingSoon}
                                                />
                                                {!!asset.price && (
                                                    <button
                                                        type="button"
                                                        onClick={comingSoon}
                                                        className="spx-btn spx-btn-accent"
                                                    >
                                                        Buy now
                                                    </button>
                                                )}
                                            </>
                                        }
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AssetDetailScreen;
