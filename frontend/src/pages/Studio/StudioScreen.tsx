// src/screens/StudioScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import Logo from '@assets/svg/logo';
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-2xl">
                <button
                    onClick={onClose}
                    disabled={isPublishing}
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-xl text-gray-600 transition-colors hover:bg-gray-300 disabled:opacity-50"
                >
                    ×
                </button>
                
                <h2 className="mb-4 text-2xl font-bold text-gray-800">
                    Publish Asset
                </h2>
                
                <p className="mb-4 text-gray-600">
                    You're about to publish "{assetTitle}" to the marketplace.
                </p>
                
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-2">
                            Price (optional)
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                            <input
                                type="text"
                                id="price"
                                value={price}
                                onChange={handlePriceChange}
                                placeholder="0.00"
                                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                disabled={isPublishing}
                            />
                        </div>
                        {priceError && (
                            <p className="mt-1 text-sm text-red-600">{priceError}</p>
                        )}
                        <p className="mt-1 text-xs text-gray-500">
                            Leave empty for free assets
                        </p>
                    </div>
                    
                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPublishing}
                            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isPublishing || !!priceError}
                            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isPublishing ? 'Publishing...' : 'Publish'}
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
        <div className="h-screen w-full bg-black">
            <div className="flex h-full w-full gap-8">
                {/* Left Sidebar */}
                <div
                    ref={leftTargetRef}
                    className={`flex h-full flex-col items-center justify-between overflow-hidden border-r border-gray-600 bg-neutral-900 p-3 text-white transition-all duration-300`}
                    style={{ width: visibility.leftSideBar ? 200 : 100 }}
                >
                    <div className="flex items-center gap-3 p-3">
                        <Logo width="24px" />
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
                            first_name={'P'}
                            last_name={'S'}
                            onClick={function (): void {
                                throw new Error('Function not implemented.');
                            }}
                        />
                    </div>
                </div>
                <div>
                    <button onClick={toggleSidebar}>
                        <RightArrow width={'24px'} classname={'fill-white'} />
                    </button>
                </div>

                {/* Right Section */}
                <div className="flex w-full flex-col gap-8 p-3">
                    <div className="relative flex w-full items-center justify-between py-3 text-white">
                        <div className="text-2xl font-bold">WELCOME, USER</div>
                        <div className="flex max-w-full gap-x-2 rounded-xl bg-gray-800 p-3">
                            <label htmlFor="gsearch">
                                <Search
                                    width="24px"
                                    height="24px"
                                    classname={''}
                                />
                            </label>
                            <input
                                type="search"
                                id="gsearch"
                                placeholder="Search"
                                className="text-black outline-none"
                            />
                        </div>
                        <button
                            className="mr-2 cursor-pointer rounded-xl border-t border-l border-white/50 bg-white/10 px-6 py-3 backdrop-blur-xs"
                            onClick={() => navigate('/publish')}
                        >
                            Add Model+
                        </button>
                    </div>

                    {/* Success/Error Messages */}
                    {publishSuccess && (
                        <div className="rounded-lg bg-green-600 p-4 text-white">
                            <div className="flex items-center justify-between">
                                <span>{publishSuccess}</span>
                                <button
                                    onClick={() => setPublishSuccess(null)}
                                    className="ml-4 text-green-200 hover:text-white"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    )}

                    {publishError && (
                        <div className="rounded-lg bg-red-600 p-4 text-white">
                            <div className="flex items-center justify-between">
                                <span>{publishError}</span>
                                <button
                                    onClick={() => setPublishError(null)}
                                    className="ml-4 text-red-200 hover:text-white"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Assets Grid */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 max-md:grid-cols-1">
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
                                    className="relative cursor-pointer rounded-lg border border-neutral-600 bg-gray-900 p-4 text-white hover:ring-2 hover:ring-blue-500"
                                    onClick={() =>
                                        navigate(`/studio/asset/${asset.assetId}`)
                                    }
                                >
                                    <div className="mb-3 h-40 w-full overflow-hidden rounded">
                                        {previewUrl ? (
                                            <img
                                                src={previewUrl}
                                                alt={asset.title}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-gray-700">
                                                <span className="text-sm text-gray-400">
                                                    No Preview
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Status Badge */}
                                    <div className="absolute top-3 left-3">
                                        {isPublished ? (
                                            <span className="rounded bg-green-600 px-2 py-1 text-xs font-semibold">
                                                Published
                                            </span>
                                        ) : asset.status === 'completed' ? (
                                            <span className="rounded bg-blue-600 px-2 py-1 text-xs font-semibold">
                                                Ready
                                            </span>
                                        ) : (
                                            <span className="rounded bg-yellow-600 px-2 py-1 text-xs font-semibold">
                                                {asset.status}
                                            </span>
                                        )}
                                    </div>

                                    {/* Action buttons container - positioned at top right */}
                                    <div className="absolute top-3 right-3 flex flex-col gap-2">
                                        {modelUrl && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setCurrentModelUrl(
                                                        modelUrl
                                                    );
                                                    setShowPreview(true);
                                                }}
                                                className="rounded bg-blue-600 px-2 py-1 text-xs transition-colors hover:bg-blue-700"
                                            >
                                                Preview
                                            </button>
                                        )}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleReport(asset.assetId);
                                            }}
                                            disabled={analyzingAssets.has(
                                                asset.assetId
                                            )}
                                            className="rounded bg-yellow-600 px-2 py-1 text-xs transition-colors hover:bg-yellow-700 disabled:opacity-50"
                                        >
                                            {analyzingAssets.has(asset.assetId)
                                                ? 'Analyzing…'
                                                : 'Report'}
                                        </button>
                                        {canPublish && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handlePublishClick(asset.assetId, asset.title);
                                                }}
                                                disabled={publishingAssets.has(asset.assetId)}
                                                className="rounded bg-green-600 px-2 py-1 text-xs transition-colors hover:bg-green-700 disabled:opacity-50"
                                            >
                                                {publishingAssets.has(asset.assetId)
                                                    ? 'Publishing…'
                                                    : 'Publish'}
                                            </button>
                                        )}
                                    </div>

                                    <h3 className="mb-2 text-lg font-semibold">
                                        {asset.title}
                                    </h3>
                                    <div className="flex items-center justify-between text-sm text-gray-400">
                                        <span className="capitalize">Status: {asset.status}</span>
                                        {asset.price && (
                                            <span className="font-semibold text-green-400">
                                                ${asset.price}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        {assets.length === 0 && (
                            <div className="col-span-full text-center text-gray-400">
                                No models found. Add one via Add Model+.
                            </div>
                        )}
                    </div>
                </div>
            </div>

           

            {/* Publish Modal */}
            {showPublishModal && currentPublishAsset && (
                <PublishModal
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
                        setShowPreview(false); // ← This was the bug: was set to true
                        setCurrentModelUrl(null);
                    }}
                />
            )}
            {showReport && reportJson && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="relative max-h-[90vh] w-full max-w-6xl overflow-hidden rounded-lg bg-white shadow-2xl">
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
                            <h2 className="text-2xl font-bold text-gray-800">
                                Model Analysis Report
                            </h2>
                            <button
                                onClick={() => setShowReport(false)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 text-xl text-gray-600 transition-colors hover:bg-gray-300"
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
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="relative w-full max-w-md rounded-lg bg-white p-6">
                        <button
                            onClick={() => setReportError(null)}
                            className="absolute top-2 right-2 text-xl"
                        >
                            &times;
                        </button>
                        <h2 className="mb-4 text-2xl text-red-600">
                            Analysis Error
                        </h2>
                        <p className="text-sm text-red-500">{reportError}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudioScreen;
