import React, { useState } from 'react';
import {
    type LicenseDetailsInput,
    setAssetLicensing,
} from '@graphql/mutations/SetAssetLicensingMutation';
import type {
    DownloadTypeEnum,
    LicenseTypeEnum,
} from '@graphql/mutations/__generated__/SetAssetLicensingMutation.graphql';

interface LicensingPublishModalProps {
    assetId: string;
    assetTitle: string;
    onClose: () => void;
    onPublish: (assetId: string, price?: number) => void;
    isPublishing: boolean;
}

// License information templates
const LICENSE_INFO: Record<
    string,
    {
        name: string;
        description: string;
        permissions: Partial<LicenseDetailsInput>;
    }
> = {
    CC_BY: {
        name: 'Creative Commons Attribution',
        description:
            'Others can copy, distribute, display, and perform your work, and make derivative works based on it only if they give you credit.',
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: true,
            modificationsAllowed: true,
            redistributionAllowed: true,
        },
    },
    CC_BY_SA: {
        name: 'Creative Commons Attribution-ShareAlike',
        description:
            'Others can remix, transform, and build upon your work even for commercial purposes, as long as they credit you and license their new creations under identical terms.',
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: true,
            modificationsAllowed: true,
            redistributionAllowed: true,
        },
    },
    CC_BY_NC: {
        name: 'Creative Commons Attribution-NonCommercial',
        description:
            'Others can remix, transform, and build upon your work non-commercially, and must credit you.',
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: false,
            modificationsAllowed: true,
            redistributionAllowed: true,
        },
    },
    CC_BY_NC_SA: {
        name: 'Creative Commons Attribution-NonCommercial-ShareAlike',
        description:
            'Others can remix, transform, and build upon your work non-commercially, as long as they credit you and license their new creations under identical terms.',
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: false,
            modificationsAllowed: true,
            redistributionAllowed: true,
        },
    },
    CC_BY_ND: {
        name: 'Creative Commons Attribution-NoDerivs',
        description:
            'Others can copy and distribute your work, but cannot change it in any way or use it commercially.',
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: false,
            modificationsAllowed: false,
            redistributionAllowed: true,
        },
    },
    CC_BY_NC_ND: {
        name: 'Creative Commons Attribution-NonCommercial-NoDerivs',
        description:
            "The most restrictive license. Only allows others to download and share as long as they credit you, but they can't change them or use them commercially.",
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: false,
            modificationsAllowed: false,
            redistributionAllowed: true,
        },
    },
    CC0: {
        name: 'Public Domain (CC0)',
        description:
            'You waive all your rights to the work and dedicate it to the public domain.',
        permissions: {
            attributionRequired: false,
            commercialUseAllowed: true,
            modificationsAllowed: true,
            redistributionAllowed: true,
        },
    },
    ROYALTY_FREE_STANDARD: {
        name: 'Royalty-Free Standard',
        description: 'Standard commercial license for unlimited projects.',
        permissions: {
            attributionRequired: false,
            commercialUseAllowed: true,
            modificationsAllowed: true,
            redistributionAllowed: false,
        },
    },
    ROYALTY_FREE_EXTENDED: {
        name: 'Royalty-Free Extended',
        description:
            'Extended commercial license with additional usage rights.',
        permissions: {
            attributionRequired: false,
            commercialUseAllowed: true,
            modificationsAllowed: true,
            redistributionAllowed: true,
        },
    },
    PERSONAL: {
        name: 'Personal Use Only',
        description: 'Can only be used for personal, non-commercial projects.',
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: false,
            modificationsAllowed: true,
            redistributionAllowed: false,
        },
    },
    EDITORIAL: {
        name: 'Editorial Use Only',
        description:
            'Can only be used for editorial purposes (news, education, etc.).',
        permissions: {
            attributionRequired: true,
            commercialUseAllowed: false,
            modificationsAllowed: false,
            redistributionAllowed: false,
        },
    },
};

type Step = 'download' | 'license' | 'pricing' | 'confirm';

export const LicensingPublishModal: React.FC<LicensingPublishModalProps> = ({
    assetId,
    assetTitle,
    onClose,
    onPublish,
    isPublishing,
}) => {
    const [currentStep, setCurrentStep] = useState<Step>('download');
    const [downloadType, setDownloadType] = useState<DownloadTypeEnum>('FREE');
    const [licenseType, setLicenseType] = useState<LicenseTypeEnum>('CC_BY');
    const [price, setPrice] = useState<string>('');
    const [priceError, setPriceError] = useState<string>('');
    const [customLicenseText, setCustomLicenseText] = useState<string>('');
    const [isSettingLicense, setIsSettingLicense] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Custom permissions for advanced users
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [customPermissions, setCustomPermissions] = useState<
        Partial<LicenseDetailsInput>
    >({});

    const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setPrice(value);

        if (value && (isNaN(Number(value)) || Number(value) < 0)) {
            setPriceError('Price must be a valid positive number');
        } else {
            setPriceError('');
        }
    };

    const handleNext = () => {
        if (currentStep === 'download') {
            setCurrentStep('license');
        } else if (currentStep === 'license') {
            if (downloadType === 'STORE') {
                setCurrentStep('pricing');
            } else {
                setCurrentStep('confirm');
            }
        } else if (currentStep === 'pricing') {
            setCurrentStep('confirm');
        }
    };

    const handleBack = () => {
        if (currentStep === 'license') {
            setCurrentStep('download');
        } else if (currentStep === 'pricing') {
            setCurrentStep('license');
        } else if (currentStep === 'confirm') {
            if (downloadType === 'STORE') {
                setCurrentStep('pricing');
            } else {
                setCurrentStep('license');
            }
        }
    };

    const canProceed = () => {
        if (currentStep === 'download') return true;
        if (currentStep === 'license') return true;
        if (currentStep === 'pricing') return !priceError && price !== '';
        return true;
    };

    const handleConfirm = async () => {
        setIsSettingLicense(true);
        setError(null);

        // Get license permissions
        const basePermissions = LICENSE_INFO[licenseType]?.permissions || {};
        const finalPermissions = showAdvanced
            ? { ...basePermissions, ...customPermissions }
            : basePermissions;

        const licenseDetails: LicenseDetailsInput = {
            licenseType: licenseType,
            customLicenseText:
                licenseType === 'CUSTOM' ? customLicenseText : undefined,
            attributionRequired: finalPermissions.attributionRequired ?? false,
            commercialUseAllowed:
                finalPermissions.commercialUseAllowed ?? false,
            modificationsAllowed:
                finalPermissions.modificationsAllowed ?? false,
            redistributionAllowed:
                finalPermissions.redistributionAllowed ?? false,
            restrictions: finalPermissions.restrictions ?? [],
        };

        // First, set the licensing
        setAssetLicensing(assetId, downloadType, licenseDetails, {
            onSuccess: () => {
                // After licensing is set, publish the asset
                const priceValue =
                    downloadType === 'STORE' && price
                        ? Number(price)
                        : undefined;
                onPublish(assetId, priceValue);
            },
            onError: (err) => {
                setIsSettingLicense(false);
                setError(err.message);
            },
        });
    };

    const getLicenseInfo = () =>
        LICENSE_INFO[licenseType] || {
            name: 'Custom License',
            description: '',
            permissions: {},
        };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
            <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-700 bg-gray-900 shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-700 bg-gray-800 px-6 py-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white">
                            Publish Asset
                        </h2>
                        <p className="mt-1 text-sm text-gray-400">
                            "{assetTitle}"
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        disabled={isPublishing || isSettingLicense}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-700 text-xl text-gray-400 transition-colors hover:bg-gray-600 hover:text-white disabled:opacity-50"
                    >
                        ×
                    </button>
                </div>

                {/* Progress Steps */}
                <div className="border-b border-gray-700 bg-gray-800/50 px-6 py-4">
                    <div className="flex items-center justify-between">
                        {(
                            [
                                'download',
                                'license',
                                ...(downloadType === 'STORE'
                                    ? ['pricing']
                                    : []),
                                'confirm',
                            ] as Step[]
                        ).map((step, index, array) => (
                            <React.Fragment key={step}>
                                <div
                                    className={`flex items-center gap-2 ${currentStep === step ? 'text-blue-400' : array.indexOf(currentStep) > index ? 'text-green-400' : 'text-gray-500'}`}
                                >
                                    <div
                                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${currentStep === step ? 'border-blue-400 bg-blue-400/20' : array.indexOf(currentStep) > index ? 'border-green-400 bg-green-400/20' : 'border-gray-600'}`}
                                    >
                                        {array.indexOf(currentStep) > index
                                            ? '✓'
                                            : index + 1}
                                    </div>
                                    <span className="hidden text-sm font-medium capitalize sm:inline">
                                        {step}
                                    </span>
                                </div>
                                {index < array.length - 1 && (
                                    <div
                                        className={`mx-2 h-0.5 flex-1 ${array.indexOf(currentStep) > index ? 'bg-green-400' : 'bg-gray-600'}`}
                                    />
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {error && (
                        <div className="mb-4 rounded-xl border border-red-500/50 bg-red-600/20 p-4 text-white">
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
                                <span className="font-medium">{error}</span>
                            </div>
                        </div>
                    )}

                    {/* Step 1: Download Type */}
                    {currentStep === 'download' && (
                        <div className="space-y-4">
                            <h3 className="mb-4 text-xl font-bold text-white">
                                How can users download this asset?
                            </h3>

                            <div className="space-y-3">
                                <label
                                    className={`flex cursor-pointer items-start gap-4 rounded-xl border-2 p-4 transition-all ${downloadType === 'NO' ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-600'}`}
                                >
                                    <input
                                        type="radio"
                                        name="downloadType"
                                        value="NO"
                                        checked={downloadType === 'NO'}
                                        onChange={(e) =>
                                            setDownloadType(
                                                e.target
                                                    .value as DownloadTypeEnum
                                            )
                                        }
                                        className="mt-1"
                                    />
                                    <div className="flex-1">
                                        <div className="font-semibold text-white">
                                            No Download
                                        </div>
                                        <div className="mt-1 text-sm text-gray-400">
                                            Asset can only be viewed, not
                                            downloaded. Perfect for showcasing
                                            your work.
                                        </div>
                                    </div>
                                </label>

                                <label
                                    className={`flex cursor-pointer items-start gap-4 rounded-xl border-2 p-4 transition-all ${downloadType === 'FREE' ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-600'}`}
                                >
                                    <input
                                        type="radio"
                                        name="downloadType"
                                        value="FREE"
                                        checked={downloadType === 'FREE'}
                                        onChange={(e) =>
                                            setDownloadType(
                                                e.target
                                                    .value as DownloadTypeEnum
                                            )
                                        }
                                        className="mt-1"
                                    />
                                    <div className="flex-1">
                                        <div className="font-semibold text-white">
                                            Free Download
                                        </div>
                                        <div className="mt-1 text-sm text-gray-400">
                                            Anyone can download this asset for
                                            free. Great for building your
                                            portfolio and community.
                                        </div>
                                    </div>
                                </label>

                                <label
                                    className={`flex cursor-pointer items-start gap-4 rounded-xl border-2 p-4 transition-all ${downloadType === 'STORE' ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-600'}`}
                                >
                                    <input
                                        type="radio"
                                        name="downloadType"
                                        value="STORE"
                                        checked={downloadType === 'STORE'}
                                        onChange={(e) =>
                                            setDownloadType(
                                                e.target
                                                    .value as DownloadTypeEnum
                                            )
                                        }
                                        className="mt-1"
                                    />
                                    <div className="flex-1">
                                        <div className="font-semibold text-white">
                                            Paid Download (Store)
                                        </div>
                                        <div className="mt-1 text-sm text-gray-400">
                                            Users must purchase before
                                            downloading. Monetize your hard
                                            work.
                                        </div>
                                    </div>
                                </label>
                            </div>
                        </div>
                    )}

                    {/* Step 2: License Type */}
                    {currentStep === 'license' && (
                        <div className="space-y-4">
                            <h3 className="mb-4 text-xl font-bold text-white">
                                Choose a License
                            </h3>

                            <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-2">
                                {Object.entries(LICENSE_INFO).map(
                                    ([key, info]) => (
                                        <label
                                            key={key}
                                            className={`group flex cursor-pointer flex-col rounded-xl border-2 p-4 transition-all ${licenseType === key ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-600'}`}
                                            title={info.description}
                                        >
                                            <div className="flex items-start gap-3">
                                                <input
                                                    type="radio"
                                                    name="licenseType"
                                                    value={key}
                                                    checked={
                                                        licenseType === key
                                                    }
                                                    onChange={(e) =>
                                                        setLicenseType(
                                                            e.target
                                                                .value as LicenseTypeEnum
                                                        )
                                                    }
                                                    className="mt-1 flex-shrink-0"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="text-sm font-semibold text-white">
                                                        {info.name}
                                                    </div>
                                                    <div className="mt-1 line-clamp-2 text-xs text-gray-400 transition-all group-hover:line-clamp-none">
                                                        {info.description}
                                                    </div>
                                                </div>
                                            </div>
                                        </label>
                                    )
                                )}
                            </div>

                            {/* Selected License Details */}
                            <div className="rounded-xl border border-gray-700 bg-gray-800 p-4">
                                <h4 className="mb-3 font-semibold text-white">
                                    License Details
                                </h4>
                                <div className="space-y-2 text-sm">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={
                                                getLicenseInfo().permissions
                                                    .attributionRequired
                                                    ? 'text-green-400'
                                                    : 'text-red-400'
                                            }
                                        >
                                            {getLicenseInfo().permissions
                                                .attributionRequired
                                                ? '✓'
                                                : '✗'}
                                        </span>
                                        <span className="text-gray-300">
                                            Attribution Required
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={
                                                getLicenseInfo().permissions
                                                    .commercialUseAllowed
                                                    ? 'text-green-400'
                                                    : 'text-red-400'
                                            }
                                        >
                                            {getLicenseInfo().permissions
                                                .commercialUseAllowed
                                                ? '✓'
                                                : '✗'}
                                        </span>
                                        <span className="text-gray-300">
                                            Commercial Use
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={
                                                getLicenseInfo().permissions
                                                    .modificationsAllowed
                                                    ? 'text-green-400'
                                                    : 'text-red-400'
                                            }
                                        >
                                            {getLicenseInfo().permissions
                                                .modificationsAllowed
                                                ? '✓'
                                                : '✗'}
                                        </span>
                                        <span className="text-gray-300">
                                            Modifications Allowed
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={
                                                getLicenseInfo().permissions
                                                    .redistributionAllowed
                                                    ? 'text-green-400'
                                                    : 'text-red-400'
                                            }
                                        >
                                            {getLicenseInfo().permissions
                                                .redistributionAllowed
                                                ? '✓'
                                                : '✗'}
                                        </span>
                                        <span className="text-gray-300">
                                            Redistribution Allowed
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {licenseType === 'CUSTOM' && (
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-gray-200">
                                        Custom License Text
                                    </label>
                                    <textarea
                                        value={customLicenseText}
                                        onChange={(e) =>
                                            setCustomLicenseText(e.target.value)
                                        }
                                        rows={4}
                                        className="w-full resize-none rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white placeholder-gray-500 focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                        placeholder="Enter your custom license terms..."
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step 3: Pricing (only for STORE) */}
                    {currentStep === 'pricing' && downloadType === 'STORE' && (
                        <div className="space-y-4">
                            <h3 className="mb-4 text-xl font-bold text-white">
                                Set Your Price
                            </h3>

                            <div>
                                <label
                                    htmlFor="price"
                                    className="mb-3 block text-sm font-medium text-gray-200"
                                >
                                    Price (USD)
                                </label>
                                <div className="relative">
                                    <span className="absolute top-1/2 left-4 -translate-y-1/2 transform text-lg text-gray-400">
                                        $
                                    </span>
                                    <input
                                        type="text"
                                        id="price"
                                        value={price}
                                        onChange={handlePriceChange}
                                        placeholder="0.00"
                                        className="w-full rounded-lg border border-gray-600 bg-gray-800 py-4 pr-4 pl-10 text-lg text-white placeholder-gray-500 transition-colors focus:border-transparent focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    />
                                </div>
                                {priceError && (
                                    <p className="mt-2 text-sm text-red-400">
                                        {priceError}
                                    </p>
                                )}
                                <p className="mt-2 text-xs text-gray-400">
                                    Set a competitive price for your asset.
                                    Consider quality, complexity, and market
                                    rates.
                                </p>
                            </div>

                            {/* Pricing Tips */}
                            <div className="rounded-xl border border-blue-500/30 bg-blue-600/10 p-4">
                                <h4 className="mb-2 flex items-center gap-2 font-semibold text-blue-400">
                                    <svg
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                    Pricing Tips
                                </h4>
                                <ul className="space-y-1 text-sm text-gray-300">
                                    <li>
                                        • Consider your asset's quality and
                                        uniqueness
                                    </li>
                                    <li>
                                        • Research similar assets in the
                                        marketplace
                                    </li>
                                    <li>
                                        • You can always adjust pricing later
                                    </li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* Step 4: Confirmation */}
                    {currentStep === 'confirm' && (
                        <div className="space-y-6">
                            <h3 className="mb-4 text-xl font-bold text-white">
                                Review & Publish
                            </h3>

                            <div className="space-y-4">
                                <div className="rounded-xl border border-gray-700 bg-gray-800 p-4">
                                    <div className="mb-1 text-sm text-gray-400">
                                        Download Type
                                    </div>
                                    <div className="text-lg font-semibold text-white">
                                        {downloadType === 'NO' && 'No Download'}
                                        {downloadType === 'FREE' &&
                                            'Free Download'}
                                        {downloadType === 'STORE' &&
                                            'Paid Download'}
                                    </div>
                                </div>

                                <div className="rounded-xl border border-gray-700 bg-gray-800 p-4">
                                    <div className="mb-1 text-sm text-gray-400">
                                        License
                                    </div>
                                    <div className="text-lg font-semibold text-white">
                                        {getLicenseInfo().name}
                                    </div>
                                    <div className="mt-2 text-sm text-gray-400">
                                        {getLicenseInfo().description}
                                    </div>
                                </div>

                                {downloadType === 'STORE' && price && (
                                    <div className="rounded-xl border border-gray-700 bg-gray-800 p-4">
                                        <div className="mb-1 text-sm text-gray-400">
                                            Price
                                        </div>
                                        <div className="text-2xl font-bold text-green-400">
                                            ${price}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="rounded-xl border border-yellow-500/30 bg-yellow-600/10 p-4">
                                <div className="flex items-start gap-3">
                                    <svg
                                        className="mt-0.5 h-6 w-6 flex-shrink-0 text-yellow-400"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-1.964-1.333-2.732 0L3.082 16c-.77 1.333.192 3 1.732 3z"
                                        />
                                    </svg>
                                    <div>
                                        <div className="mb-1 font-semibold text-yellow-400">
                                            Before you publish
                                        </div>
                                        <div className="text-sm text-gray-300">
                                            Make sure all information is
                                            correct. Once published, your asset
                                            will be visible to all users
                                            according to the settings above.
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="border-t border-gray-700 bg-gray-800/50 px-6 py-4">
                    <div className="flex justify-between gap-3">
                        {currentStep !== 'download' && (
                            <button
                                type="button"
                                onClick={handleBack}
                                disabled={isPublishing || isSettingLicense}
                                className="rounded-lg border border-gray-600 px-6 py-3 font-medium text-gray-300 transition-colors hover:bg-gray-700 disabled:opacity-50"
                            >
                                Back
                            </button>
                        )}

                        <div className="ml-auto flex gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isPublishing || isSettingLicense}
                                className="rounded-lg border border-gray-600 px-6 py-3 font-medium text-gray-300 transition-colors hover:bg-gray-700 disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            {currentStep === 'confirm' ? (
                                <button
                                    onClick={handleConfirm}
                                    disabled={isPublishing || isSettingLicense}
                                    className="rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-3 font-medium text-white shadow-lg shadow-green-500/20 transition-all hover:from-green-700 hover:to-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isPublishing || isSettingLicense ? (
                                        <div className="flex items-center gap-2">
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                                            Publishing...
                                        </div>
                                    ) : (
                                        'Publish to Marketplace'
                                    )}
                                </button>
                            ) : (
                                <button
                                    onClick={handleNext}
                                    disabled={!canProceed()}
                                    className="rounded-lg bg-blue-600 px-8 py-3 font-medium text-white transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Next
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
