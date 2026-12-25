import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLazyLoadQuery } from 'react-relay';
import { StudioScreenQuery } from '@graphql/queries/StudioScreenQuery';
import type { StudioScreenQuery as StudioScreenQueryType } from '@graphql/queries/__generated__/StudioScreenQuery.graphql';
import PreviewModal from '@components/PreviewModal';
import { publishAsset } from '@graphql/mutations/PublishAssetMutation';
import { analyzeAsset } from '@graphql/mutations/AnalyzeAssetMutation';
import { ReportViewer } from '@components/ReportViewer';
import { LicensingPublishModal } from '@components/LicensingPublishModal';
import { useSnackbar } from 'notistack';
import { SubHeading } from '@components/SubHeading';
import Modal from '@components/Modal';
import { Heading } from '@components/Heading';
import { useAuthStore } from '@stores/authStore';
import {
    ContextMenu,
    ContextMenuItem,
    useContextMenu,
} from '@components/ContextMenu';

type Asset = NonNullable<
    NonNullable<StudioScreenQueryType['response']['myAssets']>[number]
>;

const Dashboard: React.FC = () => {
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();

    const [showPreview, setShowPreview] = useState(false);
    const [currentModelUrl, setCurrentModelUrl] = useState<string | null>(null);

    const [showReport, setShowReport] = useState(false);
    const [reportJson, setReportJson] = useState<Record<
        string,
        unknown
    > | null>(null);
    const [analyzingAssets, setAnalyzingAssets] = useState<Set<string>>(
        new Set()
    );

    // Publish modal state
    const [showPublishModal, setShowPublishModal] = useState(false);
    const [currentPublishAsset, setCurrentPublishAsset] = useState<{
        id: string;
        title: string;
    } | null>(null);
    const [publishingAssets, setPublishingAssets] = useState<Set<string>>(
        new Set()
    );

    const user = useAuthStore((state) => state.user);
    const menu = useContextMenu<Asset>();

    const fixUrl = (url: string) =>
        url.replace('://localstack:4566', '://127.0.0.1:4566');

    const handleReport = (assetId: string) => {
        setAnalyzingAssets((prev) => new Set(prev).add(assetId));

        analyzeAsset(
            assetId,
            (resp) => {
                setAnalyzingAssets((prev) => {
                    const next = new Set(prev);
                    next.delete(assetId);
                    return next;
                });

                const payload = resp.analyzeAsset;

                if (!payload) {
                    enqueueSnackbar('No analysis data returned from server.', {
                        variant: 'error',
                    });
                    return;
                }

                if (!payload.success || !payload.result) {
                    enqueueSnackbar(payload.error || 'Analysis failed.', {
                        variant: 'error',
                    });
                    return;
                }

                try {
                    const parsed =
                        typeof payload.result.json === 'string'
                            ? JSON.parse(payload.result.json)
                            : payload.result.json;

                    if (!parsed || typeof parsed !== 'object') {
                        throw new Error('Invalid analysis report format.');
                    }

                    setReportJson(parsed);
                    setShowReport(true);
                } catch (error) {
                    enqueueSnackbar(
                        error instanceof Error
                            ? error.message
                            : 'Unable to process analysis report.',
                        { variant: 'error' }
                    );
                }
            },
            (err) => {
                setAnalyzingAssets((prev) => {
                    const next = new Set(prev);
                    next.delete(assetId);
                    return next;
                });

                enqueueSnackbar(err.message || 'Asset analysis failed.', {
                    variant: 'error',
                });
            }
        );
    };

    const handlePublishClick = (assetId: string, assetTitle: string) => {
        setCurrentPublishAsset({ id: assetId, title: assetTitle });
        setShowPublishModal(true);
    };

    const handlePublish = (assetId: string, price?: number) => {
        setPublishingAssets((prev) => new Set(prev).add(assetId));

        publishAsset(assetId, price, {
            onSuccess: () => {
                setPublishingAssets((prev) => {
                    const next = new Set(prev);
                    next.delete(assetId);
                    return next;
                });

                setShowPublishModal(false);
                setCurrentPublishAsset(null);

                enqueueSnackbar(
                    `Asset "${currentPublishAsset?.title}" published successfully!`,
                    { variant: 'success' }
                );
            },
            onError: (error) => {
                setPublishingAssets((prev) => {
                    const next = new Set(prev);
                    next.delete(assetId);
                    return next;
                });

                enqueueSnackbar(error.message || 'Asset publishing failed.', {
                    variant: 'error',
                });
            },
        });
    };

    const getMenuItems = (asset: Asset): ContextMenuItem[] => {
        const modelUrl = asset.mainModelFile?.downloadUrl;
        const isAnalyzing = analyzingAssets.has(asset.assetId);
        const isPublishing = publishingAssets.has(asset.assetId);
        const items: ContextMenuItem[] = [];

        if (modelUrl) {
            items.push({
                label: 'Preview',
                onSelect: () => {
                    setCurrentModelUrl(fixUrl(modelUrl));
                    setShowPreview(true);
                },
            });
        }
        items.push({
            label: isAnalyzing ? 'Analyzing...' : 'Report',
            disabled: isAnalyzing,
            onSelect: () => handleReport(asset.assetId),
        });
        if (asset.status === 'uploaded' && !asset.isPublished) {
            items.push({
                label: isPublishing ? 'Publishing...' : 'Publish',
                disabled: isPublishing,
                onSelect: () => handlePublishClick(asset.assetId, asset.title),
            });
        }
        return items;
    };

    const data = useLazyLoadQuery<StudioScreenQueryType>(
        StudioScreenQuery,
        {},
        { fetchPolicy: 'store-and-network' }
    );

    const assets = data.myAssets || [];

    return (
        <div className="p-8">
            <Heading
                text={`Welcome, ${user?.firstName} ${user?.lastName}`}
                level={3}
                variant="page"
                className="mb-4"
            />

            <div className="mb-4 flex items-center justify-between">
                <Heading
                    text={`${assets.length} Assets`}
                    level={3}
                    variant="section"
                />
            </div>

            {/* Assets Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {assets.map((asset) => {
                    if (!asset) return null;
                    const previewUrl = asset.previewImage?.downloadUrl
                        ? fixUrl(asset.previewImage.downloadUrl)
                        : null;

                    return (
                        <div
                            key={asset.assetId}
                            className="group relative cursor-pointer rounded-xl border border-border bg-card p-4 shadow-sm backdrop-blur-sm transition-all duration-200 hover:border-primary/60 hover:shadow-md"
                            onClick={() =>
                                navigate(`/studio/asset/${asset.assetId}`)
                            }
                            onContextMenu={(e) => menu.open(e, asset)}
                        >
                            <div className="mb-4 h-48 w-full overflow-hidden rounded-xl bg-surface-muted">
                                {previewUrl ? (
                                    <img
                                        src={previewUrl}
                                        alt={asset.title}
                                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center bg-surface-muted">
                                        <div className="text-center">
                                            <svg
                                                className="mx-auto mb-2 h-12 w-12 text-muted-foreground/60"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                            >
                                                {/* Keep your existing path */}
                                            </svg>
                                            <span className="text-sm text-muted-foreground">
                                                No Preview
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-between">
                                <div>
                                    <SubHeading
                                        text={asset.title}
                                        className="mb-2 line-clamp-1"
                                    >
                                        {asset.title}
                                    </SubHeading>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="capitalize dark:text-neutral-50/50">
                                            Status: {asset.status}
                                        </span>
                                        {asset.price && (
                                            <span className="rounded-full bg-green-600/20 px-2 py-1 text-green-400">
                                                ${asset.price}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-label={`Actions for ${asset.title}`}
                                    aria-haspopup="menu"
                                    aria-expanded={
                                        menu.state?.data.assetId ===
                                        asset.assetId
                                    }
                                    onClick={(e) => menu.open(e, asset)}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        className="h-5 w-5"
                                    >
                                        <circle cx="12" cy="5" r="1.75" />
                                        <circle cx="12" cy="12" r="1.75" />
                                        <circle cx="12" cy="19" r="1.75" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    );
                })}
                {assets.length === 0 && (
                    <div className="col-span-full py-20 text-center">
                        <div className="mx-auto max-w-md">
                            <svg
                                className="mx-auto mb-4 h-16 w-16 text-muted-foreground/50"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1}
                                    d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                                />
                            </svg>

                            <h3 className="mb-2 font-display text-xl font-semibold text-foreground">
                                No assets found
                            </h3>
                        </div>
                    </div>
                )}
            </div>

            <ContextMenu
                anchor={menu.state}
                items={menu.state ? getMenuItems(menu.state.data) : []}
                onClose={menu.close}
            />

            {/* Publish Modal */}
            {showPublishModal && currentPublishAsset && (
                <LicensingPublishModal
                    assetId={currentPublishAsset.id}
                    assetTitle={currentPublishAsset.title}
                    onClose={() => {
                        setShowPublishModal(false);
                        setCurrentPublishAsset(null);
                    }}
                    onPublish={handlePublish}
                    isPublishing={publishingAssets.has(currentPublishAsset.id)}
                />
            )}
            {/* Preview Modal */}
            {showPreview && currentModelUrl && (
                <PreviewModal
                    modelUrl={currentModelUrl}
                    onClose={() => {
                        setShowPreview(false);
                        setCurrentModelUrl(null);
                    }}
                />
            )}
            <Modal
                isOpen={showReport && !!reportJson}
                onClose={() => setShowReport(false)}
                size="twoxl"
                ariaLabel="Model Analysis Report"
                backgroundClass="bg-surface"
            >
                <div className="flex max-h-[85vh] flex-col">
                    <div className="flex items-center justify-between border-b border-border px-6 py-4">
                        <h2 className="font-display text-xl font-semibold text-foreground">
                            Model Analysis Report
                        </h2>

                        <button
                            type="button"
                            onClick={() => setShowReport(false)}
                            aria-label="Close report"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground"
                        >
                            ×
                        </button>
                    </div>

                    <div className="overflow-y-auto p-6">
                        {reportJson && <ReportViewer data={reportJson} />}
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default Dashboard;
