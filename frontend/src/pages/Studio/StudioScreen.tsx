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
import { useAuthStore } from '@stores/authStore';
import { LicensingPublishModal } from '@components/LicensingPublishModal';
import BackButton from '@components/BackButton';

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
            <div className="relative w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-6 shadow-2xl">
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
                    You're about to publish "
                    <span className="font-semibold text-white">
                        {assetTitle}
                    </span>
                    " to the marketplace.
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <label
                            htmlFor="price"
                            className="mb-3 block text-sm font-medium text-gray-200"
                        >
                            Price (optional)
                        </label>
                        <div className="relative">
                            <span className="absolute top-1/2 left-4 -translate-y-1/2 transform text-gray-400">
                                $
                            </span>
                            <input
                                type="text"
                                id="price"
                                value={price}
                                onChange={handlePriceChange}
                                placeholder="0.00"
                                className="w-full rounded-lg border border-gray-600 bg-gray-800 py-3 pr-4 pl-10 text-white placeholder-gray-500 transition-colors focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-50"
                                disabled={isPublishing}
                            />
                        </div>
                        {priceError && (
                            <p className="mt-2 text-sm text-red-400">
                                {priceError}
                            </p>
                        )}
                        <p className="mt-2 text-xs text-gray-400">
                            Leave empty for free assets
                        </p>
                    </div>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isPublishing}
                            className="rounded-lg border border-gray-600 px-6 py-3 font-medium text-gray-300 transition-colors hover:bg-gray-800 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isPublishing || !!priceError}
                            className="rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-3 font-medium text-white shadow-lg shadow-green-500/20 transition-all hover:from-green-700 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isPublishing ? (
                                <div className="flex items-center gap-2">
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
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
    const [publishingAssets, setPublishingAssets] = useState<Set<string>>(
        new Set()
    );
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
            width: isVisible ? 250 : 100,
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

        publishAsset(assetId, price, {
            onSuccess: (response) => {
                setPublishingAssets((prev) => {
                    const newSet = new Set(prev);
                    newSet.delete(assetId);
                    return newSet;
                });

                setShowPublishModal(false);
                setCurrentPublishAsset(null);
                setPublishSuccess(
                    `Asset "${currentPublishAsset?.title}" has been published successfully!`
                );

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
            },
        });
    };

    // --- Fetch user assets via Relay ---
    const data = useLazyLoadQuery<StudioScreenQueryType>(
        StudioScreenQuery,
        {},
        { fetchPolicy: 'store-or-network' }
    );

    const assets = data.myAssets || [];

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-neutral-50 text-neutral-900 dark:bg-neutral-900">
            <div className="absolute -right-[100px] -bottom-[100px] h-[450px] w-[450px] rounded-full bg-[radial-gradient(circle,_#ffcf5c,_#ff9147,_#d63448,_#8e2ba0,_#3b1672,_#0b1039)] opacity-75"></div>
            <div className="absolute -top-[100px] -left-[100px] h-[450px] w-[450px] overflow-hidden rounded-full bg-[radial-gradient(circle,_#ff007f,_#ff007f,_#ff007f,_#632bff,_#632bff,_#632bff)] opacity-75" />

            <div className="z-10 flex min-h-screen w-full gap-8 backdrop-blur-3xl">
                {/* Left Sidebar */}
                <div
                    ref={leftTargetRef}
                    className={`fixed top-0 left-0 flex h-screen flex-col items-center justify-between overflow-hidden bg-neutral-50/70 text-neutral-800 transition-all duration-300 dark:bg-neutral-900/70 dark:text-neutral-50`}
                    style={{ width: visibility.leftSideBar ? 250 : 100 }}
                >
                    <BackButton
                        onClick={() => navigate(-1)}
                        baseclass="absolute top-0 left-0"
                        classname="fill-neutral-900 transition-colors duration-200 hover:fill-neutral-700 dark:fill-neutral-50 dark:hover:fill-neutral-300"
                    />
                    <Logo width={'20px'} classname="mt-12 mr-3 w-full p-3" />
                    <div className="w-full space-y-4 pl-4 dark:text-neutral-50/50">
                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-l-lg p-2 transition-colors ${
                                currentPath === '/studio'
                                    ? 'border-r-3 border-purple-800 bg-neutral-900/10 dark:bg-neutral-50/10'
                                    : ''
                            }`}
                            onClick={() => navigate('/studio')}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke-width="1.5"
                                stroke="currentColor"
                                className="size-6"
                            >
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605"
                                />
                            </svg>

                            {visibility.leftSideBar && (
                                <span
                                    className={`whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/studio'
                                            ? 'text-purple-600'
                                            : ''
                                    }`}
                                >
                                    Dashboard
                                </span>
                            )}
                        </div>

                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-l-lg p-2 transition-colors ${
                                currentPath === '/publish'
                                    ? 'border-r-3 border-purple-800 bg-neutral-900/10 dark:bg-neutral-50/10'
                                    : ''
                            }`}
                            onClick={() => navigate('/publish')}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke-width="1.5"
                                stroke="currentColor"
                                className="size-6"
                            >
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M12 10.5v6m3-3H9m4.06-7.19-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"
                                />
                            </svg>

                            {visibility.leftSideBar && (
                                <span
                                    className={`whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/publish'
                                            ? 'text-purple-600'
                                            : ''
                                    }`}
                                >
                                    Publish
                                </span>
                            )}
                        </div>
                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-l-lg p-2 transition-colors ${
                                currentPath === '/analytics'
                                    ? 'border-r-3 border-purple-800 bg-neutral-900/10 dark:bg-neutral-50/10'
                                    : ''
                            }`}
                            onClick={() => navigate('/analytics')}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke-width="1.5"
                                stroke="currentColor"
                                className="size-6"
                            >
                                <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z"
                                />
                            </svg>

                            {visibility.leftSideBar && (
                                <span
                                    className={`whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/analytics'
                                            ? 'text-purple-600'
                                            : ''
                                    }`}
                                >
                                    Analytics
                                </span>
                            )}
                        </div>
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
                    className="fixed top-1/2 left-0 z-10 flex -translate-y-1/2 items-center transition-all duration-300"
                    style={{ left: visibility.leftSideBar ? 255 : 100 }}
                >
                    <button
                        onClick={toggleSidebar}
                        className="rounded-lg border border-neutral-900/50 bg-neutral-50 p-2 dark:border-neutral-50/50 dark:bg-neutral-900 dark:text-neutral-50"
                    >
                        <RightArrow
                            width={'24px'}
                            classname={'dark:fill-neutral-50'}
                        />
                    </button>
                </div>

                {/* Right Section */}
                <div
                    className="relative flex w-full flex-col gap-8 bg-neutral-50/60 p-6 text-neutral-800 transition-all duration-300 dark:bg-neutral-900/60 dark:text-neutral-50"
                    style={{ marginLeft: visibility.leftSideBar ? 250 : 100 }}
                >
                    {/* Top Bar */}
                    <div className="flex w-full items-center justify-between py-3">
                        <span className="text-2xl font-bold dark:text-neutral-50">
                            Studio Dashboard
                        </span>
                        <div className="flex items-center gap-4">
                            <div className="flex max-w-full gap-x-2 rounded-xl border border-neutral-900/50 p-3 dark:border-neutral-50/50">
                                <label htmlFor="gsearch">
                                    <Search
                                        width="24px"
                                        height="24px"
                                        classname={'dark:stroke-neutral-50'}
                                    />
                                </label>
                                <input
                                    type="search"
                                    id="gsearch"
                                    placeholder="Search assets..."
                                    className="w-48 placeholder-gray-400 outline-none dark:text-neutral-50"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Success/Error Messages */}
                    {publishSuccess && (
                        <div className="rounded-xl border border-green-500/50 bg-green-600/20 p-4 text-white">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500">
                                        <svg
                                            className="h-4 w-4 text-white"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={3}
                                                d="M5 13l4 4L19 7"
                                            />
                                        </svg>
                                    </div>
                                    <span className="font-medium">
                                        {publishSuccess}
                                    </span>
                                </div>
                                <button
                                    onClick={() => setPublishSuccess(null)}
                                    className="ml-4 text-green-300 transition-colors hover:text-white"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    )}

                    {publishError && (
                        <div className="rounded-xl border border-red-500/50 bg-red-600/20 p-4 text-white">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500">
                                        <svg
                                            className="h-4 w-4 text-white"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={3}
                                                d="M6 18L18 6M6 6l12 12"
                                            />
                                        </svg>
                                    </div>
                                    <span className="font-medium">
                                        {publishError}
                                    </span>
                                </div>
                                <button
                                    onClick={() => setPublishError(null)}
                                    className="ml-4 text-red-300 transition-colors hover:text-white"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Assets Grid Header */}
                    <div className="flex items-center justify-between text-lg dark:text-neutral-50/50">
                        <span>Assets ({assets.length})</span>
                        <span>Manage and publish your 3D assets</span>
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
                            const canPublish =
                                asset.status === 'uploaded' && !isPublished;
                            return (
                                <div
                                    key={asset.assetId}
                                    className="group relative cursor-pointer rounded-xl border border-neutral-900/50 bg-neutral-50/10 p-4 backdrop-blur-xs transition-all hover:border-purple-600 dark:border-neutral-50/50 dark:bg-neutral-800/10"
                                    onClick={() =>
                                        navigate(
                                            `/studio/asset/${asset.assetId}`
                                        )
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
                                                    <svg
                                                        className="mx-auto mb-2 h-12 w-12 text-gray-600"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        stroke="currentColor"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={1}
                                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                        />
                                                    </svg>
                                                    <span className="text-sm text-gray-400">
                                                        No Preview
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex justify-between">
                                        <div>
                                            <h3 className="mb-2 line-clamp-1 text-lg transition-colors group-hover:text-purple-600 dark:text-neutral-50">
                                                {asset.title}
                                            </h3>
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
                                        {/* Action buttons container - positioned at top right */}
                                        <div className="flex flex-col gap-2">
                                            {modelUrl && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setCurrentModelUrl(
                                                            modelUrl
                                                        );
                                                        setShowPreview(true);
                                                    }}
                                                    className="rounded-lg border border-neutral-900/50 px-3 py-1 text-xs font-medium hover:text-purple-600 dark:border-neutral-50/50"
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
                                                className="rounded-lg border border-neutral-900/50 px-3 py-1 text-xs font-medium hover:text-purple-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-50/50"
                                            >
                                                {analyzingAssets.has(
                                                    asset.assetId
                                                ) ? (
                                                    <div className="flex items-center gap-1">
                                                        <div className="h-3 w-3 animate-spin rounded-full border border-yellow-300 border-t-transparent"></div>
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
                                                        handlePublishClick(
                                                            asset.assetId,
                                                            asset.title
                                                        );
                                                    }}
                                                    disabled={publishingAssets.has(
                                                        asset.assetId
                                                    )}
                                                    className="rounded-lg border border-neutral-900/50 px-3 py-1 text-xs font-medium hover:text-purple-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-50/50"
                                                >
                                                    {publishingAssets.has(
                                                        asset.assetId
                                                    ) ? (
                                                        <div className="flex items-center gap-1">
                                                            <div className="h-3 w-3 animate-spin rounded-full border border-green-300 border-t-transparent"></div>
                                                            Publishing
                                                        </div>
                                                    ) : (
                                                        'Publish'
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        {assets.length === 0 && (
                            <div className="col-span-full py-16 text-center">
                                <div className="mx-auto max-w-md">
                                    <svg
                                        className="mx-auto mb-4 h-16 w-16 text-gray-600"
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
                                    <h3 className="mb-2 text-xl font-semibold text-gray-400">
                                        No assets found
                                    </h3>
                                    <p className="mb-6 text-gray-500">
                                        Get started by uploading your first 3D
                                        model
                                    </p>
                                    <button
                                        onClick={() => navigate('/publish')}
                                        className="rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-3 font-medium text-white shadow-lg transition-all hover:from-blue-600 hover:to-purple-700"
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
                    <div className="relative max-h-[90vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-gray-700 bg-gray-900 shadow-2xl">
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
                    <div className="relative w-full max-w-md rounded-2xl border border-gray-700 bg-gray-900 p-6">
                        <button
                            onClick={() => setReportError(null)}
                            className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-gray-800 text-xl text-gray-400 transition-colors hover:bg-gray-700 hover:text-white"
                        >
                            ×
                        </button>
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600">
                                <svg
                                    className="h-6 w-6 text-white"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                                    />
                                </svg>
                            </div>
                            <h2 className="text-2xl font-bold text-red-400">
                                Analysis Error
                            </h2>
                        </div>
                        <p className="text-gray-300">{reportError}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudioScreen;
