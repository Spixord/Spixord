// Publish.tsx

import React, { useEffect, useRef, useState } from 'react';
import Logo from '@assets/svg/logo';
import Google from '@assets/svg/google';
import Apple from '@assets/svg/apple';
import Rig from '@assets/svg/rig';
import Hdri from '@assets/svg/hdri';
import gsap from 'gsap';
import RightArrow from '@assets/svg/rightarrow';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heading } from '@components/Heading';
import { useAuthStore } from '@stores/authStore';
import environment from '../../environment';

import {
    completeAssetUpload,
    type FileUploadInput,
    generateAssetUploadUrls,
} from '@graphql/mutations/UploadAssetMutation';
import { UserProfilePicture } from '@components/UserProfilePicture';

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

const Publish = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;
    const leftTargetRef = useRef<HTMLDivElement>(null);
    const leftContentRef = useRef<HTMLDivElement>(null);

    // Sidebar visibility state
    const [visibility, setVisibility] = useState({ leftSideBar: true });
    const visibilityService = useRef(new VisibilityService()).current;

    const user = useAuthStore((state) => state.user);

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
            {
                opacity: isVisible ? 1 : 0,
                duration: 0.2,
                ease: 'power2.inOut',
            },
            '<'
        );
    };

    // ─── Form state for metadata + files ─────────────────────────────
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [selectedFormat, setSelectedFormat] = useState('FORMAT');
    const [polyCount, setPolyCount] = useState('POLYCOUNT');
    const [resolution, setResolution] = useState('RESOLUTION');
    const [boneCount, setBoneCount] = useState('BONECOUNT');
    const [dynamicRange, setDynamicRange] = useState('DYNAMICRANGE');
    const [environmentType, setEnvironmentType] = useState('ENVIRONMENTTYPE');
    const [rigType, setRigType] = useState('RIGTYPE');
    const [textureType, setTextureType] = useState('TEXTURETYPE');
    const [uvStatus, setUvStatus] = useState('UVSTATUS');
    const [category, setCategory] = useState('CATEGORY');

    const [assetType, setAssetType] = useState('model');
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');

    // For holding File objects before upload
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    // Track which file is "primary" (by index in selectedFiles)
    const [primaryFileIndex, setPrimaryFileIndex] = useState<number | null>(
        null
    );

    const [selectedPreviewFile, setSelectedPreviewFile] = useState<File | null>(
        null
    );

    // **NEW**: hold the returned assetId so we can call completeAssetUpload later
    const [assetId, setAssetId] = useState<string | null>(null);

    // Store presigned URLs & fileKeys
    const [uploadUrls, setUploadUrls] = useState<string[]>([]);
    const [fileKeys, setFileKeys] = useState<string[]>([]);

    const [previewUploadUrl, setPreviewUploadUrl] = useState<string | null>(
        null
    );
    const [previewFileKey, setPreviewFileKey] = useState<string | null>(null);
    // Loading / error / success state
    const [uploading, setUploading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [uploadSuccess, setUploadSuccess] = useState(false);

    // Add useEffect to reset fields when asset type changes
    useEffect(() => {
        setSelectedFormat('FORMAT');
        setPolyCount('POLYCOUNT');
        setResolution('RESOLUTION');
        setSelectedFiles([]);
        setPrimaryFileIndex(null);
    }, [assetType]);

    // Update the file input accept attribute based on asset type
    const getFileAccept = () => {
        switch (assetType) {
            case 'model':
                return '.obj,.fbx,.gltf,.blend,.maya,.glb,.dae,.x3d,.max,.ma,.mb';
            case 'texture':
                return '.jpg,.jpeg,.png,.gif,.webp,.tga,.bmp,.tiff,.tif';
            case 'hdri':
                return '.hdr,.exr';
            case 'rig':
                return '.rig,.chr,.fbx';
            default:
                return '.obj,.fbx,.gltf,.blend,.maya';
        }
    };

    const getFileDescription = () => {
        switch (assetType) {
            case 'model':
                return '.OBJ, .FBX, .GLTF, .BLEND, .MAYA';
            case 'texture':
                return '.JPG, .PNG, .TIFF, .TGA, .WEBP';
            case 'hdri':
                return '.HDR, .EXR';
            case 'rig':
                return '.RIG, .CHR, .FBX';
            default:
                return '.OBJ, .FBX, .GLTF, .BLEND, .MAYA';
        }
    };

    // When the user selects files via the hidden <input>
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const fileList = Array.from(e.target.files);
            setSelectedFiles(fileList);
            // By default, mark the first file as primary if none chosen yet
            if (fileList.length > 0 && primaryFileIndex === null) {
                setPrimaryFileIndex(0);
            }
        }
    };

    const handlePreviewChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedPreviewFile(e.target.files[0]);
        }
    };

    // Helper to build the array of FileUploadInput for the mutation
    const buildFileInputs = (): FileUploadInput[] =>
        selectedFiles.map((file, idx) => ({
            filename: file.name,
            contentType: file.type,
            size: file.size,
            isPrimary: primaryFileIndex === idx,
            purpose: assetType,
        }));

    const handleAddTag = () => {
        if (tagInput.trim() && !tags.includes(tagInput.trim())) {
            setTags([...tags, tagInput.trim()]);
            setTagInput('');
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setTags(tags.filter((tag) => tag !== tagToRemove));
    };

    const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddTag();
        }
    };

    // ─── 1) Call generateAssetUploadUrls → get (assetId, uploadUrls[], fileKeys[]) ─────────────
    const handleGenerateUrl = () => {
        if (!title.trim()) {
            setErrorMsg('Title is required.');
            return;
        }
        if (selectedFiles.length === 0) {
            setErrorMsg(`Please select at least one ${assetType} file.`);
            return;
        }
        if (!selectedPreviewFile) {
            setErrorMsg('Please select a preview image.');
            return;
        }
        if (
            assetType === 'model' &&
            (selectedFormat === 'FORMAT' || polyCount === 'POLYCOUNT')
        ) {
            setErrorMsg('Please select format and poly count for 3D models.');
            return;
        }
        if (
            assetType === 'texture' &&
            (selectedFormat === 'FORMAT' || resolution === 'RESOLUTION')
        ) {
            setErrorMsg('Please select format and resolution for textures.');
            return;
        }
        if (
            assetType === 'hdri' &&
            (selectedFormat === 'FORMAT' || resolution === 'RESOLUTION')
        ) {
            setErrorMsg('Please select format and resolution for HDRI.');
            return;
        }
        if (assetType === 'rig' && selectedFormat === 'FORMAT') {
            setErrorMsg('Please select format for rigs.');
            return;
        }
        setErrorMsg(null);
        setUploading(true);

        const variables = {
            title,
            description,
            assetType,
            format: selectedFormat !== 'FORMAT' ? selectedFormat : '',
            polyCount: polyCount !== 'POLYCOUNT' ? polyCount : '',
            resolution: resolution !== 'RESOLUTION' ? resolution : undefined,
            boneCount: boneCount !== 'BONECOUNT' ? boneCount : '',
            dynamicRange: dynamicRange !== 'DYNAMICRANGE' ? dynamicRange : '',
            environmentType:
                environmentType !== 'ENVIRONMENTTYPE' ? environmentType : '',
            rigType: rigType !== 'RIGTYPE' ? rigType : '',
            textureType: textureType !== 'TEXTURETYPE' ? textureType : '',
            uvStatus: uvStatus !== 'UVSTATUS' ? uvStatus : '',
            category: category !== 'CATEGORY' ? category : '',
            tags: tags,
            files: buildFileInputs(),
            previewImage: {
                filename: selectedPreviewFile.name,
                contentType: selectedPreviewFile.type,
                size: selectedPreviewFile.size,
                isPrimary: true,
                purpose: 'preview',
            },
        };

        generateAssetUploadUrls(
            variables,
            (response) => {
                const payload = response.generateAssetUploadUrls;
                if (!payload) {
                    setErrorMsg('No response payload.');
                    setUploading(false);
                    return;
                }
                if (payload.error) {
                    setErrorMsg(payload.error);
                    setUploading(false);
                    return;
                }
                // **Store assetId** so we can call completeAssetUpload after the S3-PUTs
                setAssetId(payload.assetId ?? null);

                const urlsRaw = payload.uploadUrls;
                const urlsFiltered: string[] = Array.isArray(urlsRaw)
                    ? urlsRaw.filter((u): u is string => typeof u === 'string')
                    : [];
                setUploadUrls(urlsFiltered);

                const keysRaw = payload.fileKeys;
                const keysFiltered: string[] = Array.isArray(keysRaw)
                    ? keysRaw.filter((k): k is string => typeof k === 'string')
                    : [];
                setFileKeys(keysFiltered);
                setPreviewUploadUrl(payload.previewUploadUrl ?? null);
                setPreviewFileKey(payload.previewFileKey ?? null);

                // Once URLs are set, proceed to actual file upload
                uploadAllFiles(urlsFiltered, payload.previewUploadUrl);
            },
            (error) => {
                console.error('Error generating presigned URLs:', error);
                setErrorMsg(error.message);
                setUploading(false);
            }
        );
    };

    // ─── 2) Upload each file via fetch PUT to the presigned URLs ─────────────────────────────
    const uploadAllFiles = async (
        urls: string[],
        previewUrl?: string | null
    ) => {
        try {
            await Promise.all(
                urls.map((url, idx) => {
                    const file = selectedFiles[idx];
                    // On many setups, LocalStack is bound to 127.0.0.1 instead of "localstack"
                    const fixedUrl = url.replace(
                        '://localstack:4566',
                        '://127.0.0.1:4566'
                    );
                    return fetch(fixedUrl, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': file.type,
                        },
                        body: file,
                    }).then((res) => {
                        if (!res.ok) {
                            throw new Error(`Failed to upload: ${file.name}`);
                        }
                    });
                })
            );
            if (previewUrl && selectedPreviewFile) {
                await fetch(
                    previewUrl.replace(
                        '://localstack:4566',
                        '://127.0.0.1:4566'
                    ),
                    {
                        method: 'PUT',
                        headers: { 'Content-Type': selectedPreviewFile.type },
                        body: selectedPreviewFile,
                    }
                ).then((res) => {
                    if (!res.ok)
                        throw new Error(
                            `Failed to upload preview: ${selectedPreviewFile.name}`
                        );
                });
            }

            setUploadSuccess(true);

            // **3) Once all files are uploaded to S3, call completeAssetUpload**
            if (assetId) {
                completeAssetUpload(
                    assetId,
                    (response) => {
                        const payload = response.completeAssetUpload;
                        if (!payload) {
                            console.warn('No payload from completeAssetUpload');
                            return;
                        }
                        if (payload.error) {
                            console.warn(
                                'completeAssetUpload error:',
                                payload.error
                            );
                            return;
                        }
                        console.log('Asset marked "completed" in backend.');
                        // If you want to navigate somewhere after publishing, you can do it here.
                        // e.g. navigate(`/studio/asset/${payload.asset?.assetId}`);
                    },
                    (error) => {
                        console.error('Error completing asset upload:', error);
                    }
                );
            }

            setUploading(false);
        } catch (err) {
            const error = err as Error;
            console.error(error);
            setErrorMsg(error.message || 'Unknown error during file upload.');
            setUploading(false);
        }
    };

    // ─── 4) Final form submit handler just triggers step 1 ─────────────────────────────
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleGenerateUrl();
    };

    return (
        <div className="min-h-screen w-full bg-black">
            <div className="flex min-h-screen w-full gap-8">
                {/* Left Sidebar */}
                <div
                    ref={leftTargetRef}
                    className={`fixed top-0 left-0 flex h-screen flex-col items-center justify-between overflow-hidden border-r border-gray-600 bg-neutral-900 p-3 text-white transition-all duration-300`}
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
                            onClick={() => {
                                navigate('/studio');
                            }}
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
                            onClick={() => {
                                navigate('/publish');
                            }}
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
                                currentPath === '/analytics'
                                    ? 'bg-white/10'
                                    : ''
                            }`}
                            onClick={() => navigate('/analytics')}
                        >
                            <Rig width="32px" height="32px" />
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
                        {/*<button onClick={() => navigate('/account')}><Account width="40px" classname="fill-white" /></button>*/}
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
                    style={{ left: visibility.leftSideBar ? 200 : 100 }}
                >
                    <button
                        onClick={toggleSidebar}
                        className="rounded-lg border border-gray-600 bg-neutral-900 p-2 transition-colors hover:bg-gray-800"
                    >
                        <RightArrow width={'24px'} classname={'fill-white'} />
                    </button>
                </div>

                {/* Right / Main Content */}
                <div
                    className="flex w-full flex-col gap-8 p-6 transition-all duration-300"
                    style={{ marginLeft: visibility.leftSideBar ? 200 : 100 }}
                >
                    {/* Top Bar */}
                    <div className="flex w-full items-center justify-between py-3 text-white">
                        <div className="text-2xl font-bold">PUBLISH ASSET</div>
                        <button
                            className="cursor-pointer rounded-xl border border-gray-600 bg-gray-800 px-6 py-3 font-medium text-white transition-colors hover:bg-gray-700"
                            onClick={() => navigate('/store')}
                        >
                            Back to store
                        </button>
                    </div>

                    {/* Upload Form */}
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-6 rounded-2xl border border-gray-700 bg-gray-900 p-8"
                    >
                        <Heading
                            text={'UPLOAD ASSET'}
                            classname={
                                'mb-2 w-full text-center text-2xl font-bold text-white'
                            }
                        />

                        {/* Title + Description */}
                        <div className="grid grid-cols-1 gap-6">
                            <div className="flex flex-col gap-2 text-white">
                                <label
                                    htmlFor="asset-title"
                                    className="font-semibold text-gray-200"
                                >
                                    Title *
                                </label>
                                <input
                                    id="asset-title"
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Enter asset title..."
                                    className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                            </div>

                            <div className="flex flex-col gap-2 text-white">
                                <label
                                    htmlFor="asset-description"
                                    className="font-semibold text-gray-200"
                                >
                                    Description (optional)
                                </label>
                                <textarea
                                    id="asset-description"
                                    value={description}
                                    onChange={(e) =>
                                        setDescription(e.target.value)
                                    }
                                    placeholder="Enter a short description..."
                                    className="h-24 resize-none rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                        </div>

                        {/* Tags Input */}
                        <div className="flex flex-col gap-2 text-white">
                            <label
                                htmlFor="asset-tags"
                                className="font-semibold text-gray-200"
                            >
                                Tags (optional)
                            </label>
                            <div className="flex gap-2">
                                <input
                                    id="asset-tags"
                                    type="text"
                                    value={tagInput}
                                    onChange={(e) =>
                                        setTagInput(e.target.value)
                                    }
                                    onKeyDown={handleTagKeyDown}
                                    placeholder="Add tags and press Enter..."
                                    className="flex-1 rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                                <button
                                    type="button"
                                    onClick={handleAddTag}
                                    className="rounded-lg bg-blue-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-600"
                                >
                                    Add
                                </button>
                            </div>
                            {tags.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {tags.map((tag, index) => (
                                        <span
                                            key={index}
                                            className="flex items-center gap-2 rounded-full border border-blue-500/50 bg-blue-500/20 px-3 py-1 text-sm text-blue-300"
                                        >
                                            {tag}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleRemoveTag(tag)
                                                }
                                                className="transition-colors hover:text-red-400"
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Asset Type Selection */}
                        <div className="flex flex-col gap-3 text-white">
                            <label className="font-semibold text-gray-200">
                                Asset Type *
                            </label>
                            <div className="flex gap-6">
                                {[
                                    { value: 'model', label: '3D Model' },
                                    { value: 'texture', label: 'Texture' },
                                    { value: 'hdri', label: 'HDRI' },
                                    { value: 'rig', label: 'Rig' },
                                ].map((type) => (
                                    <label
                                        key={type.value}
                                        className="group flex cursor-pointer items-center gap-3"
                                    >
                                        <input
                                            type="radio"
                                            name="asset-type"
                                            value={type.value}
                                            checked={assetType === type.value}
                                            onChange={(e) =>
                                                setAssetType(e.target.value)
                                            }
                                            className="h-5 w-5 border-gray-600 bg-gray-800 text-blue-500 focus:ring-2 focus:ring-blue-500"
                                        />
                                        <span className="transition-colors group-hover:text-gray-300">
                                            {type.label}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* File Picker */}
                        <div className="flex flex-col gap-3">
                            <label className="font-semibold text-gray-200">
                                {assetType.charAt(0).toUpperCase() +
                                    assetType.slice(1)}{' '}
                                Files *
                            </label>
                            <div className="flex w-full items-center justify-center">
                                <label
                                    htmlFor="file-upload"
                                    className="hover:bg-gray-750 flex h-48 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-600 bg-gray-800 transition-all hover:border-gray-500"
                                >
                                    <div className="flex flex-col items-center justify-center text-white">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            className="mb-2 h-10 w-10 text-gray-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                                            />
                                        </svg>
                                        <p className="text-lg font-medium text-gray-200">
                                            <span className="font-semibold">
                                                Click to upload
                                            </span>{' '}
                                            or drag and drop
                                        </p>
                                        <p className="mt-1 text-sm text-gray-400">
                                            {getFileDescription()}
                                        </p>
                                    </div>
                                    <input
                                        id="file-upload"
                                        type="file"
                                        accept={getFileAccept()}
                                        multiple
                                        className="hidden"
                                        onChange={handleFileChange}
                                    />
                                </label>
                            </div>
                        </div>

                        {/* Show Selected Files & Mark Primary */}
                        {selectedFiles.length > 0 && (
                            <div className="rounded-lg border border-gray-700 bg-gray-800 p-4">
                                <p className="mb-3 font-semibold text-gray-200">
                                    Selected Files:
                                </p>
                                <ul className="space-y-2">
                                    {selectedFiles.map((file, idx) => (
                                        <li
                                            key={idx}
                                            className="bg-gray-750 flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-gray-700"
                                        >
                                            <input
                                                type="radio"
                                                name="primary-file"
                                                checked={
                                                    primaryFileIndex === idx
                                                }
                                                onChange={() =>
                                                    setPrimaryFileIndex(idx)
                                                }
                                                className="h-4 w-4 border-gray-600 text-blue-500 focus:ring-2 focus:ring-blue-500"
                                            />
                                            <span className="flex-1 truncate text-white">
                                                {file.name}
                                            </span>
                                            <span className="rounded bg-gray-600 px-2 py-1 text-xs text-gray-400">
                                                {(
                                                    file.size /
                                                    (1024 * 1024)
                                                ).toFixed(2)}{' '}
                                                MB
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                <p className="mt-3 text-sm text-gray-400">
                                    * Choose one as the &#34;primary&#34; file
                                    (will be used as the main asset file)
                                </p>
                            </div>
                        )}

                        {/* Preview Image Upload */}
                        <div className="flex flex-col gap-3">
                            <label className="font-semibold text-gray-200">
                                Preview Image *
                            </label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handlePreviewChange}
                                    className="block w-full rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors file:mr-4 file:rounded-lg file:border-0 file:bg-blue-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-blue-600"
                                />
                            </div>
                            {selectedPreviewFile && (
                                <div className="flex items-center gap-3 rounded-lg border border-gray-700 bg-gray-800 p-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded bg-gray-700">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            className="h-6 w-6 text-gray-400"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                            />
                                        </svg>
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium text-white">
                                            {selectedPreviewFile.name}
                                        </p>
                                        <p className="text-sm text-gray-400">
                                            {(
                                                selectedPreviewFile.size /
                                                (1024 * 1024)
                                            ).toFixed(2)}{' '}
                                            MB
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Dropdowns for format, polyCount, resolution */}
                        {/* Conditional Metadata Fields Based on Asset Type */}
                        {assetType === 'model' && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Format *
                                    </label>
                                    <select
                                        value={selectedFormat}
                                        onChange={(e) =>
                                            setSelectedFormat(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="FORMAT">
                                            Select Format
                                        </option>
                                        {[
                                            'OBJ',
                                            'FBX',
                                            'GLTF',
                                            'GLB',
                                            'BLEND',
                                            'MAX',
                                            'MA',
                                            'MB',
                                            'DAE',
                                            'X3D',
                                        ].map((format) => (
                                            <option key={format} value={format}>
                                                {format}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Poly Count *
                                    </label>
                                    <select
                                        value={polyCount}
                                        onChange={(e) =>
                                            setPolyCount(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="POLYCOUNT">
                                            Select Poly Count
                                        </option>
                                        {[
                                            'Low (< 10K)',
                                            'Medium (10K - 50K)',
                                            'High (50K - 100K)',
                                            'Very High (> 100K)',
                                        ].map((count) => (
                                            <option key={count} value={count}>
                                                {count}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        UV Mapping
                                    </label>
                                    <select
                                        value={uvStatus}
                                        onChange={(e) =>
                                            setUvStatus(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="UVSTATUS">
                                            Select UV Status
                                        </option>
                                        {[
                                            'Unwrapped',
                                            'Overlapping',
                                            'None',
                                        ].map((uv) => (
                                            <option key={uv} value={uv}>
                                                {uv}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Category
                                    </label>
                                    <select
                                        value={category}
                                        onChange={(e) =>
                                            setCategory(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="">
                                            Select Category
                                        </option>
                                        {[
                                            'Architecture',
                                            'Interior',
                                            'Exterior',
                                            'Characters',
                                            'Creatures / Animals',
                                            'Vehicles / Cars',
                                            'Furniture',
                                            'Plants / Foliage',
                                            'Food & Beverages',
                                            'Electronics / Gadgets',
                                            'Props & Objects',
                                            'Weapons / Military',
                                            'Industrial',
                                            'Apparel / Fashion',
                                            'Jewelry',
                                            'Tools',
                                            'Environment / Landscape',
                                            'Sci-fi / Futuristic',
                                            'Space',
                                            'Low-Poly',
                                            'High-Poly',
                                            'PBR / Realistic',
                                            'Game-ready',
                                            'Rigged / Animated',
                                            '3D-print / Print-ready',
                                        ].map((cat) => (
                                            <option key={cat} value={cat}>
                                                {cat}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}

                        {assetType === 'texture' && (
                            <div className="grid grid-cols-3 gap-4">
                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Format *
                                    </label>
                                    <select
                                        value={selectedFormat}
                                        onChange={(e) =>
                                            setSelectedFormat(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="FORMAT">
                                            Select Format
                                        </option>
                                        {[
                                            'JPG',
                                            'PNG',
                                            'TIFF',
                                            'TGA',
                                            'EXR',
                                            'BMP',
                                        ].map((format) => (
                                            <option key={format} value={format}>
                                                {format}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Resolution *
                                    </label>
                                    <select
                                        value={resolution}
                                        onChange={(e) =>
                                            setResolution(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="RESOLUTION">
                                            Select Resolution
                                        </option>
                                        {[
                                            '512x512',
                                            '1K (1024x1024)',
                                            '2K (2048x2048)',
                                            '4K (4096x4096)',
                                            '8K (8192x8192)',
                                        ].map((res) => (
                                            <option key={res} value={res}>
                                                {res}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Texture Type
                                    </label>
                                    <select
                                        value={textureType}
                                        onChange={(e) =>
                                            setTextureType(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="TEXTURETYPE">
                                            Select Type
                                        </option>
                                        {[
                                            'Diffuse/Albedo',
                                            'Normal',
                                            'Roughness',
                                            'Metallic',
                                            'AO (Ambient Occlusion)',
                                            'Displacement',
                                            'Emissive',
                                            'PBR Set',
                                        ].map((type) => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}

                        {assetType === 'hdri' && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Format *
                                    </label>
                                    <select
                                        value={selectedFormat}
                                        onChange={(e) =>
                                            setSelectedFormat(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="FORMAT">
                                            Select Format
                                        </option>
                                        {['HDR', 'EXR'].map((format) => (
                                            <option key={format} value={format}>
                                                {format}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Resolution *
                                    </label>
                                    <select
                                        value={resolution}
                                        onChange={(e) =>
                                            setResolution(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="RESOLUTION">
                                            Select Resolution
                                        </option>
                                        {['2K', '4K', '8K', '12K', '16K'].map(
                                            (res) => (
                                                <option key={res} value={res}>
                                                    {res}
                                                </option>
                                            )
                                        )}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Dynamic Range
                                    </label>
                                    <select
                                        value={dynamicRange}
                                        onChange={(e) =>
                                            setDynamicRange(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="DYNAMICRANGE">
                                            Select Range
                                        </option>
                                        {[
                                            'Standard (8-bit)',
                                            'High (16-bit)',
                                            'Full (32-bit)',
                                        ].map((range) => (
                                            <option key={range} value={range}>
                                                {range}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Environment Type
                                    </label>
                                    <select
                                        value={environmentType}
                                        onChange={(e) =>
                                            setEnvironmentType(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="ENVIRONMENTTYPE">
                                            Select Environment
                                        </option>
                                        {[
                                            'Indoor',
                                            'Outdoor',
                                            'Studio',
                                            'Natural',
                                            'Urban',
                                            'Abstract',
                                        ].map((env) => (
                                            <option key={env} value={env}>
                                                {env}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}

                        {assetType === 'rig' && (
                            <div className="grid grid-cols-3 gap-4">
                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Format *
                                    </label>
                                    <select
                                        value={selectedFormat}
                                        onChange={(e) =>
                                            setSelectedFormat(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="FORMAT">
                                            Select Format
                                        </option>
                                        {[
                                            'FBX',
                                            'RIG',
                                            'CHR',
                                            'BVH',
                                            'ANIM',
                                        ].map((format) => (
                                            <option key={format} value={format}>
                                                {format}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Rig Type
                                    </label>
                                    <select
                                        value={rigType}
                                        onChange={(e) =>
                                            setRigType(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="RIGTYPE">
                                            Select Rig Type
                                        </option>
                                        {[
                                            'Biped',
                                            'Quadruped',
                                            'Creature',
                                            'Facial',
                                            'Vehicle',
                                            'Props',
                                            'Custom',
                                        ].map((type) => (
                                            <option key={type} value={type}>
                                                {type}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="font-semibold text-gray-200">
                                        Bone Count
                                    </label>
                                    <select
                                        value={boneCount}
                                        onChange={(e) =>
                                            setBoneCount(e.target.value)
                                        }
                                        className="rounded-lg border border-gray-600 bg-gray-800 px-4 py-3 text-white transition-colors outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="BONECOUNT">
                                            Select Bone Count
                                        </option>
                                        {[
                                            'Simple (< 50)',
                                            'Standard (50-100)',
                                            'Complex (100-200)',
                                            'Advanced (> 200)',
                                        ].map((count) => (
                                            <option key={count} value={count}>
                                                {count}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}

                        {/* Error / Loading / Success Messages */}
                        <div className="min-h-8">
                            {errorMsg && (
                                <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-4">
                                    <p className="font-medium text-red-400">
                                        {errorMsg}
                                    </p>
                                </div>
                            )}
                            {uploading && (
                                <div className="flex items-center gap-3 rounded-lg border border-blue-500/50 bg-blue-500/10 p-4">
                                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"></div>
                                    <p className="font-medium text-blue-400">
                                        Uploading your files...
                                    </p>
                                </div>
                            )}
                            {uploadSuccess && (
                                <div className="rounded-lg border border-green-500/50 bg-green-500/10 p-4">
                                    <p className="font-medium text-green-400">
                                        Upload successful! Your asset is being
                                        processed.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Submit Button */}
                        <div className="flex justify-center pt-4">
                            <button
                                type="submit"
                                disabled={uploading}
                                className="transform cursor-pointer rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-12 py-4 text-lg font-semibold text-white shadow-2xl shadow-blue-500/30 transition-all hover:scale-105 hover:from-blue-600 hover:to-purple-700 hover:shadow-blue-500/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {uploading
                                    ? 'Uploading...'
                                    : `Publish ${assetType.charAt(0).toUpperCase() + assetType.slice(1)}`}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Publish;
