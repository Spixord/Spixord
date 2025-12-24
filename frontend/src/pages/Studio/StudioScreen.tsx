// src/screens/StudioScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import LogoWordmark from '@assets/svg/logo-wordmark';
import Google from '@assets/svg/google';
import Apple from '@assets/svg/apple';
import Rig from '@assets/svg/rig';
import Hdri from '@assets/svg/hdri';
import Search from '@assets/svg/search';
import gsap from 'gsap';
import RightArrow from '@assets/svg/rightarrow';
import { useLocation, useNavigate } from 'react-router-dom';
import { UserProfilePicture } from '@components/UserProfilePicture';
import { useLazyLoadQuery } from 'react-relay';
import { StudioScreenQuery } from '@graphql/queries/StudioScreenQuery';
import type { StudioScreenQuery as StudioScreenQueryType } from '@graphql/queries/__generated__/StudioScreenQuery.graphql';
import PreviewModal from '@components/PreviewModal';
import { publishAsset } from '@graphql/mutations/PublishAssetMutation';
import { analyzeAsset } from '@graphql/mutations/AnalyzeAssetMutation';
import { ReportViewer } from '@components/ReportViewer';
import { useAuthStore } from '@stores/authStore';
import { LicensingPublishModal } from '@components/LicensingPublishModal';

// Visibility Service (unchanged)
class VisibilityService {
    private visibilityMap: Map<string, boolean> = new Map();

    register(id: string, isVisible: boolean = false): void {
        this.visibilityMap.set(id, isVisible);
    }

    toggle(id: string): boolean {
        if (this.visibilityMap.has(id)) {
            const newValue = !this.visibilityMap.get(id)!;
            this.visibilityMap.set(id, newValue);
            return newValue;
        } else {
            console.warn(`ID ${id} not found. Please register it first.`);
            return false;
        }
    }

    isVisible(id: string): boolean {
        return this.visibilityMap.get(id) || false;
    }
}

// Publish Modal Component
interface PublishModalProps {
    assetId: string;
    assetTitle: string;
    onClose: () => void;
    onPublish: (assetId: string, price?: number) => void;
    isPublishing: boolean;
}

const PublishModal: React.FC<PublishModalProps> = ({
    assetId,
    assetTitle,
    onClose,
    onPublish,
    isPublishing,
}) => {
    const [price, setPrice] = useState<string>('');
    const [priceError, setPriceError] = useState<string>('');

    const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setPrice(value);

        // Validate price
        if (value && (isNaN(Number(value)) || Number(value) < 0)) {
            setPriceError('Price must be a valid positive number');
        } else {
            setPriceError('');
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (priceError) return;

        const priceValue = price ? Number(price) : undefined;
        onPublish(assetId, priceValue);
    };



    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="relative w-full max-w-md rounded-2xl bg-gray-900 border border-gray-700 p-6 shadow-2xl">
                <button
                    onClick={onClose}
                    disabled={isPublishing}
                    className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-gray-800 text-xl text-gray-400 transition-colors hover:bg-gray-700 hover:text-white disabled:opacity-50"
                >
                    ×
                </button>

                <h2 className="mb-4 text-2xl font-bold text-white">
                    Publish Asset
                </h2>

                <p className="mb-6 text-gray-300">
                    You're about to publish "<span className="font-semibold text-white">{assetTitle}</span>" to the marketplace.
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <label htmlFor="price" className="block text-sm font-medium text-gray-200 mb-3">
                            Price (optional)
                        </label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400">$</span>
                            <input
                                type="text"
                                id="price"
                                value={price}
                                onChange={handlePriceChange}
                                placeholder="0.00"
                                className="w-full pl-10 pr-4 py-3 border border-gray-600 bg-gray-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors disabled:opacity-50"
                                disabled={isPublishing}
                            />
                        </div>
                        {priceError && (
                            <p className="mt-2 text-sm text-red-400">{priceError}</p>
                        )}
                        <p className="mt-2 text-xs text-gray-400">
                            Leave empty for free assets
                        </p>
                    </div>

                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPublishing}
                            className="px-6 py-3 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isPublishing || !!priceError}
                            className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-lg shadow-green-500/20"
                        >
                            {isPublishing ? (
                                <div className="flex items-center gap-2">
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    Publishing...
                                </div>
                            ) : (
                                'Publish to Marketplace'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const StudioScreen: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;
    const leftTargetRef = useRef<HTMLDivElement>(null);
    const leftContentRef = useRef<HTMLDivElement>(null);
    const [showPreview, setShowPreview] = useState(false);
    const [currentModelUrl, setCurrentModelUrl] = useState<string | null>(null);
    const [visibility, setVisibility] = useState({ leftSideBar: true });
    const [showReport, setShowReport] = useState(false);
    const [reportJson, setReportJson] = useState<Record<
        string,
        unknown
    > | null>(null);
    const [reportError, setReportError] = useState<string | null>(null);
    // const [analyzing, setAnalyzing] = useState(false);
    const [analyzingAssets, setAnalyzingAssets] = useState<Set<string>>(
        new Set()
    );

    // Publish modal state
    const [showPublishModal, setShowPublishModal] = useState(false);
    const [currentPublishAsset, setCurrentPublishAsset] = useState<{
        id: string;
        title: string;
    } | null>(null);
    const [publishingAssets, setPublishingAssets] = useState<Set<string>>(new Set());
    const [publishError, setPublishError] = useState<string | null>(null);
    const [publishSuccess, setPublishSuccess] = useState<string | null>(null);
    const user = useAuthStore((state) => state.user);

    const visibilityService = useRef(new VisibilityService()).current;

    const fixUrl = (url: string) =>
        url.replace('://localstack:4566', '://127.0.0.1:4566');

    useEffect(() => {
        visibilityService.register('leftSideBar', visibility.leftSideBar);
    }, []);

    const toggleSidebar = () => {
        const isVisible = visibilityService.toggle('leftSideBar');
        setVisibility((prev) => ({ ...prev, leftSideBar: isVisible }));

        const sidebar = leftTargetRef.current;
        const content = leftContentRef.current;
        if (!sidebar || !content) return;

        const tl = gsap.timeline();
        tl.to(sidebar, {
            width: isVisible ? 200 : 100,
            duration: 0.3,
            ease: 'power2.inOut',
        });
        tl.to(
            content,
            { opacity: isVisible ? 1 : 0, duration: 0.2, ease: 'power2.inOut' },
            '<'
        );
    };

    const handleReport = (assetId: string) => {
        setAnalyzingAssets((prev) => new Set(prev).add(assetId));

        analyzeAsset(
            assetId,
            (resp) => {
                // Remove from analyzing set
                setAnalyzingAssets((prev) => {
                    const newSet = new Set(prev);
                    newSet.delete(assetId);
                    return newSet;
                });

                // 1) Grab the payload safely
                const payload = resp.analyzeAsset;
                // 2) If the server didn't return it at all, bail
                if (!payload) {
                    setReportError('No analysis data returned from server');
                    return;
                }

                // 3) Now you can safely read success, result, error
                if (payload.success && payload.result) {
                    // setReportJson(payload.result.json);
                    const parsed =
                        typeof payload.result.json === 'string'
                            ? JSON.parse(payload.result.json)
                            : payload.result.json;
                    setReportJson(parsed);

                    setShowReport(true);
                } else {
                    setReportError(payload.error || 'Analysis failed');
                }
            },
            (err) => {
                // Remove from analyzing set
                setAnalyzingAssets((prev) => {
                    const newSet = new Set(prev);
                    newSet.delete(assetId);
                    return newSet;
                });
                setReportError(err.message);
            }
        );
    };

     const handlePublishClick = (assetId: string, assetTitle: string) => {
        setCurrentPublishAsset({ id: assetId, title: assetTitle });
        setShowPublishModal(true);
    };

    const handlePublish = (assetId: string, price?: number) => {
        setPublishingAssets((prev) => new Set(prev).add(assetId));

        publishAsset(
            assetId,
            price,
            {
                onSuccess: (response) => {
                    setPublishingAssets((prev) => {
                        const newSet = new Set(prev);
                        newSet.delete(assetId);
                        return newSet;
                    });

                    setShowPublishModal(false);
                    setCurrentPublishAsset(null);
                    setPublishSuccess(`Asset "${currentPublishAsset?.title}" has been published successfully!`);

                    // Auto-hide success message after 5 seconds
                    setTimeout(() => setPublishSuccess(null), 5000);
                },
                onError: (error) => {
                    setPublishingAssets((prev) => {
                        const newSet = new Set(prev);
                        newSet.delete(assetId);
                        return newSet;
                    });

                    setPublishError(error.message);
                }
            }
        );
    };



    // --- Fetch user assets via Relay ---
    const data = useLazyLoadQuery<StudioScreenQueryType>(
        StudioScreenQuery,
        {},
        { fetchPolicy: 'store-or-network' }
    );

    const assets = data.myAssets || [];

    return (
        <div className="min-h-screen w-full bg-black">
            <div className="flex min-h-screen w-full gap-8">
                {/* Left Sidebar */}
                <div
                    ref={leftTargetRef}
                    className={`flex h-screen flex-col items-center justify-between overflow-hidden border-r border-gray-600 bg-neutral-900 p-3 text-white transition-all duration-300 fixed left-0 top-0`}
                    style={{ width: visibility.leftSideBar ? 200 : 100 }}
                >
                    <div className="flex items-center gap-3 p-3">
                        <LogoWordmark width="24px" />
                        {visibility.leftSideBar && (
                            <span className="overflow-hidden text-lg font-bold whitespace-nowrap transition-all duration-300">
                                My Studio
                            </span>
                        )}
                    </div>
                    <div className="space-y-4" ref={leftContentRef}>
                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${
                                currentPath === '/studio' ? 'bg-white/10' : ''
                            }`}
                            onClick={() => navigate('/studio')}
                        >
                            <Google width="32px" classname="fill-white" />
                            {visibility.leftSideBar && (
                                <span
                                    className={`text-lg font-bold whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/studio'
                                            ? 'text-blue-400'
                                            : ''
                                    }`}
                                >
                                    Dashboard
                                </span>
                            )}
                        </div>

                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${
                                currentPath === '/publish' ? 'bg-white/10' : ''
                            }`}
                            onClick={() => navigate('/publish')}
                        >
                            <Apple width="32px" classname="fill-white" />
                            {visibility.leftSideBar && (
                                <span
                                    className={`text-lg font-bold whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/publish'
                                            ? 'text-blue-400'
                                            : ''
                                    }`}
                                >
                                    Publish
                                </span>
                            )}
                        </div>
                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${
                                currentPath === '/analytics' ? 'bg-white/10' : ''
                            }`}
                            onClick={() => navigate('/analytics')}
                        >
                            <Rig width="32px" height="32px"/>
                            {visibility.leftSideBar && (
                                <span
                                    className={`text-lg font-bold whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/analytics'
                                            ? 'text-blue-400'
                                            : ''
                                    }`}
                                >
                                    Analytics
                                </span>
                            )}
                        </div>
                        <Hdri width="32px" height="32px" />
                    </div>
                    <div className="py-5">
                        <UserProfilePicture
                            classname={'h-10 w-10'}
                            first_name={user?.firstName}
                            last_name={user?.lastName}
                            email={user?.email}
                            onClick={() => navigate('/account')}
                        />
                    </div>
                </div>

                <div
                    className="flex items-center fixed left-0 top-1/2 -translate-y-1/2 transition-all duration-300 z-10"
                    style={{ left: visibility.leftSideBar ? 200 : 100 }}
                >
                    <button
                        onClick={toggleSidebar}
                        className="p-2 hover:bg-gray-800 rounded-lg transition-colors bg-neutral-900 border border-gray-600"
                    >
                        <RightArrow width={'24px'} classname={'fill-white'} />
                    </button>
                </div>

                {/* Right Section */}
                <div
                    className="flex w-full flex-col gap-8 p-6 transition-all duration-300"
                    style={{ marginLeft: visibility.leftSideBar ? 200 : 100 }}
                >
                    {/* Top Bar */}
                    <div className="flex w-full items-center justify-between py-3 text-white">
                        <div className="text-2xl font-bold">MY STUDIO DASHBOARD</div>
                        <div className="flex items-center gap-4">
                            <div className="flex max-w-full gap-x-2 rounded-xl bg-gray-800 p-3">
                                <label htmlFor="gsearch">
                                    <Search
                                        width="24px"
                                        height="24px"
                                        classname={'fill-gray-400'}
                                    />
                                </label>
                                <input
                                    type="search"
                                    id="gsearch"
                                    placeholder="Search assets..."
                                    className="bg-transparent text-white outline-none placeholder-gray-400 w-48"
                                />
                            </div>
                            <button
                                className="cursor-pointer rounded-xl border border-gray-600 bg-gray-800 px-6 py-3 text-white transition-colors hover:bg-gray-700 font-medium"
                                onClick={() => navigate('/publish')}
                            >
                                Add Model+
                            </button>
                            <button
                                className="cursor-pointer rounded-xl border border-gray-600 bg-gray-800 px-6 py-3 text-white transition-colors hover:bg-gray-700 font-medium"
                                onClick={() => navigate('/store')}
                            >
                                Back to store
                            </button>
                        </div>
                    </div>

                    {/* Success/Error Messages */}
                    {publishSuccess && (
                        <div className="rounded-xl bg-green-600/20 border border-green-500/50 p-4 text-white">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500">
                                        <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                        </svg>
                                    </div>
                                    <span className="font-medium">{publishSuccess}</span>
                                </div>
                                <button
                                    onClick={() => setPublishSuccess(null)}
                                    className="ml-4 text-green-300 hover:text-white transition-colors"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    )}

                    {publishError && (
                        <div className="rounded-xl bg-red-600/20 border border-red-500/50 p-4 text-white">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500">
                                        <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </div>
                                    <span className="font-medium">{publishError}</span>
                                </div>
                                <button
                                    onClick={() => setPublishError(null)}
                                    className="ml-4 text-red-300 hover:text-white transition-colors"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Assets Grid Header */}
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-white">
                            My Assets ({assets.length})
                        </h2>
                        <div className="text-sm text-gray-400">
                            Manage and publish your 3D assets
                        </div>
                    </div>

                    {/* Assets Grid */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {assets.map((asset) => {
                            if (!asset) return null;
                            const previewUrl = asset.previewImage?.downloadUrl
                                ? fixUrl(asset.previewImage.downloadUrl)
                                : null;
                            const modelUrlRaw =
                                asset.mainModelFile?.downloadUrl;
                            const modelUrl = modelUrlRaw
                                ? fixUrl(modelUrlRaw)
                                : null;
                            const isPublished = asset.isPublished;
                            const canPublish = asset.status === 'uploaded' && !isPublished;
                            return (
                                <div
                                    key={asset.assetId}
                                    className="group relative cursor-pointer rounded-2xl border border-gray-700 bg-gray-900 p-4 text-white transition-all hover:border-gray-600 hover:shadow-2xl hover:shadow-blue-500/10"
                                    onClick={() =>
                                        navigate(`/asset/${asset.assetId}`)
                                    }
                                >
                                    <div className="mb-4 h-48 w-full overflow-hidden rounded-xl bg-gray-800">
                                        {previewUrl ? (
                                            <img
                                                src={previewUrl}
                                                alt={asset.title}
                                                className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-gray-800">
                                                <div className="text-center">
                                                    <svg className="h-12 w-12 text-gray-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                    </svg>
                                                    <span className="text-sm text-gray-400">No Preview</span>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Status Badge */}
                                    <div className="absolute top-4 left-4">
                                        {isPublished ? (
                                            <span className="rounded-full bg-green-600/90 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                                                Published
                                            </span>
                                        ) : asset.status === 'completed' ? (
                                            <span className="rounded-full bg-blue-600/90 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                                                Ready
                                            </span>
                                        ) : (
                                            <span className="rounded-full bg-yellow-600/90 px-3 py-1 text-xs font-semibold backdrop-blur-sm capitalize">
                                                {asset.status}
                                            </span>
                                        )}
                                    </div>

                                    {/* Action buttons container - positioned at top right */}
                                    <div className="absolute top-4 right-4 flex flex-col gap-2">
                                        {modelUrl && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setCurrentModelUrl(modelUrl);
                                                    setShowPreview(true);
                                                }}
                                                className="rounded-full bg-blue-600/90 px-3 py-1 text-xs font-medium transition-all hover:bg-blue-500 backdrop-blur-sm shadow-lg"
                                            >
                                                Preview
                                            </button>
                                        )}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleReport(asset.assetId);
                                            }}
                                            disabled={analyzingAssets.has(asset.assetId)}
                                            className="rounded-full bg-yellow-600/90 px-3 py-1 text-xs font-medium transition-all hover:bg-yellow-500 backdrop-blur-sm shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {analyzingAssets.has(asset.assetId) ? (
                                                <div className="flex items-center gap-1">
                                                    <div className="animate-spin rounded-full h-3 w-3 border border-yellow-300 border-t-transparent"></div>
                                                    Analyzing
                                                </div>
                                            ) : (
                                                'Report'
                                            )}
                                        </button>
                                        {canPublish && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handlePublishClick(asset.assetId, asset.title);
                                                }}
                                                disabled={publishingAssets.has(asset.assetId)}
                                                className="rounded-full bg-green-600/90 px-3 py-1 text-xs font-medium transition-all hover:bg-green-500 backdrop-blur-sm shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {publishingAssets.has(asset.assetId) ? (
                                                    <div className="flex items-center gap-1">
                                                        <div className="animate-spin rounded-full h-3 w-3 border border-green-300 border-t-transparent"></div>
                                                        Publishing
                                                    </div>
                                                ) : (
                                                    'Publish'
                                                )}
                                            </button>
                                        )}
                                    </div>

                                    <h3 className="mb-2 text-lg font-semibold line-clamp-1 group-hover:text-blue-400 transition-colors">
                                        {asset.title}
                                    </h3>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-400 capitalize">Status: {asset.status}</span>
                                        {asset.price && (
                                            <span className="font-bold text-green-400 bg-green-600/20 px-2 py-1 rounded-full">
                                                ${asset.price}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        {assets.length === 0 && (
                            <div className="col-span-full text-center py-16">
                                <div className="max-w-md mx-auto">
                                    <svg className="h-16 w-16 text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                                    </svg>
                                    <h3 className="text-xl font-semibold text-gray-400 mb-2">No assets found</h3>
                                    <p className="text-gray-500 mb-6">Get started by uploading your first 3D model</p>
                                    <button
                                        onClick={() => navigate('/publish')}
                                        className="rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-3 text-white font-medium hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg"
                                    >
                                        Upload Your First Model
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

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
            {showReport && reportJson && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
                    <div className="relative max-h-[90vh] w-full max-w-6xl overflow-hidden rounded-2xl bg-gray-900 border border-gray-700 shadow-2xl">
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-gray-700 bg-gray-800 px-6 py-4">
                            <h2 className="text-2xl font-bold text-white">
                                Model Analysis Report
                            </h2>
                            <button
                                onClick={() => setShowReport(false)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-700 text-xl text-gray-400 transition-colors hover:bg-gray-600 hover:text-white"
                            >
                                ×
                            </button>
                        </div>

                        {/* Content */}
                        <div className="max-h-[calc(90vh-120px)] overflow-auto p-6">
                            <ReportViewer data={reportJson} />
                        </div>
                    </div>
                </div>
            )}

            {/* Error modal for report errors */}
            {reportError && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
                    <div className="relative w-full max-w-md rounded-2xl bg-gray-900 border border-gray-700 p-6">
                        <button
                            onClick={() => setReportError(null)}
                            className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-gray-800 text-xl text-gray-400 transition-colors hover:bg-gray-700 hover:text-white"
                        >
                            ×
                        </button>
                        <div className="flex items-center gap-3 mb-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600">
                                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-red-400">Analysis Error</h2>
                        </div>
                        <p className="text-gray-300">{reportError}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudioScreen;