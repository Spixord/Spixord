// Publish.tsx

import React, { useEffect, useRef, useState } from 'react';
import Logo from '@assets/svg/logo';
import Account from '@assets/svg/account';
import Google from '@assets/svg/google';
import Apple from '@assets/svg/apple';
import Rig from '@assets/svg/rig';
import Hdri from '@assets/svg/hdri';
import gsap from 'gsap';
import RightArrow from '@assets/svg/rightarrow';
import Search from '@assets/svg/search';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heading } from '@components/Heading';

import {
    completeAssetUpload,
    type FileUploadInput,
    generateAssetUploadUrls,
} from '@graphql/mutations/UploadAssetMutation';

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
    const [assetType, setAssetType] = useState('model');

    // For holding File objects before upload
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    // Track which file is “primary” (by index in selectedFiles)
    const [primaryFileIndex, setPrimaryFileIndex] = useState<number | null>(
        null
    );

    const [selectedPreviewFile, setSelectedPreviewFile] = useState<File | null>(null);

    // **NEW**: hold the returned assetId so we can call completeAssetUpload later
    const [assetId, setAssetId] = useState<string | null>(null);

    // Store presigned URLs & fileKeys
    const [uploadUrls, setUploadUrls] = useState<string[]>([]);
    const [fileKeys, setFileKeys] = useState<string[]>([]);

    const [previewUploadUrl, setPreviewUploadUrl] = useState<string | null>(null);
    const [previewFileKey, setPreviewFileKey] = useState<string | null>(null);
    // Loading / error / success state
    const [uploading, setUploading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [uploadSuccess, setUploadSuccess] = useState(false);

    // Update the file input accept attribute based on asset type
const getFileAccept = () => {
    switch (assetType) {
        case 'model':
            return '.obj,.fbx,.gltf,.blend,.maya,.glb,.dae,.x3d,.max,.ma,.mb';
        case 'texture':
            return '.jpg,.jpeg,.png,.gif,.webp,.tga,.bmp,.tiff';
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
        setErrorMsg(null);
        setUploading(true);

        const variables = {
            title,
            description,
            assetType,
            format: selectedFormat !== 'FORMAT' ? selectedFormat : '',
            polyCount: Number(polyCount) || undefined,
            resolution: resolution !== 'RESOLUTION' ? resolution : undefined,
            category: undefined,
            tags: [],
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
                // **Store assetId** so we can call completeAssetUpload after the S3‐PUTs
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
    const uploadAllFiles = async (urls: string[], previewUrl?: string | null) => {
        try {
            await Promise.all(
                urls.map((url, idx) => {
                    const file = selectedFiles[idx];
                    // On many setups, LocalStack is bound to 127.0.0.1 instead of “localstack”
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
          previewUrl.replace('://localstack:4566', '://127.0.0.1:4566'),
          {
            method: 'PUT',
            headers: { 'Content-Type': selectedPreviewFile.type },
            body: selectedPreviewFile,
          }
        ).then((res) => {
          if (!res.ok)
            throw new Error(`Failed to upload preview: ${selectedPreviewFile.name}`);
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
                        console.log('Asset marked “completed” in backend.');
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
                        <Account width="40px" classname="fill-white" />
                    </div>
                </div>

                <div>
                    <button onClick={toggleSidebar}>
                        <RightArrow width={'24px'} classname={'fill-white'} />
                    </button>
                </div>

                {/* Right / Main Content */}
                <div className="flex w-full flex-col gap-8 p-3">
                    {/* Top Bar */}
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
                            onClick={() => navigate('/add-model')}
                        >
                            Add Model+
                        </button>
                    </div>

                    {/* Upload Form */}
                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4 rounded-xl border border-neutral-600 p-6"
                    >
                        <Heading
                            text={'UPLOAD ASSET'}
                            className={'w-full text-center text-2xl text-white'}
                        />

                        {/* Title + Description */}
                        <div className="flex flex-col gap-2 text-white">
                            <label
                                htmlFor="asset-title"
                                className="font-semibold"
                            >
                                Title
                            </label>
                            <input
                                id="asset-title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Enter asset title..."
                                className="rounded-md border border-gray-400 bg-gray-800 px-3 py-2 text-white outline-none"
                                required
                            />

                            <label
                                htmlFor="asset-description"
                                className="mt-2 font-semibold"
                            >
                                Description (optional)
                            </label>
                            <textarea
                                id="asset-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Enter a short description..."
                                className="h-20 rounded-md border border-gray-400 bg-gray-800 px-3 py-2 text-white outline-none"
                                
                            />
                            
                        </div>
                                                    {/* Asset Type Selection */}
                            <div className="flex flex-col gap-2 text-white">
                                <label className="font-semibold">Asset Type</label>
                                <div className="flex gap-4">
                                    {[
                                        { value: 'model', label: '3D Model' },
                                        { value: 'texture', label: 'Texture' },
                                        { value: 'hdri', label: 'HDRI' },
                                        { value: 'rig', label: 'Rig' }
                                    ].map((type) => (
                                        <label key={type.value} className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="asset-type"
                                                value={type.value}
                                                checked={assetType === type.value}
                                                onChange={(e) => setAssetType(e.target.value)}
                                                className="h-4 w-4 text-blue-500 focus:ring-blue-400"
                                            />
                                            <span>{type.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                        {/* File Picker */}
                        <div className="flex w-full items-center justify-center">
                            <label
                                htmlFor="file-upload"
                                className="flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-400 bg-gray-800 transition hover:bg-gray-700"
                            >
                                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-white">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="h-8 w-8"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7M16 3v4m0 0h-4m4 0l-4 4m4-4l4 4"
                                        />
                                    </svg>
                                    <p className="mt-2 text-sm text-white">
                                        <span className="font-semibold">
                                            Click to upload
                                        </span>{' '}
                                        or drag and drop
                                    </p>
                                    <p className="text-xs text-white">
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

                        {/* Show Selected Files & Mark Primary */}
                        {selectedFiles.length > 0 && (
                            <div className="text-white">
                                <p className="font-semibold">Selected Files:</p>
                                <ul className="mt-2 space-y-1">
                                    {selectedFiles.map((file, idx) => (
                                        <li
                                            key={idx}
                                            className="flex items-center gap-2"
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
                                                className="h-4 w-4 text-blue-500 focus:ring-blue-400"
                                            />
                                            <span className="truncate">
                                                {file.name}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                <p className="mt-1 text-sm text-gray-400">
                                    * Choose one as the &quot;primary&quot;
                                    model file (will be used by
                                    `get_main_model_file`).
                                </p>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-semibold">
                                Preview Image
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handlePreviewChange}
                                className="mt-1 block w-full rounded bg-gray-800 p-2"
                            />
                            {selectedPreviewFile && (
                                <p className="mt-1 text-sm text-gray-300">
                                Selected preview: {selectedPreviewFile.name}
                                </p>
                            )}
                        </div>

                        {/* Dropdowns for format, polyCount, resolution */}
                        <div className="flex gap-3">
                            <div>
                                <details className="rounded-lg border">
                                    <summary className="cursor-pointer bg-gray-100 p-2 font-semibold text-black">
                                        {selectedFormat}
                                    </summary>
                                    <div className="flex flex-col gap-1 p-2">
                                        {[
                                            'OBJ',
                                            'FBX',
                                            'GLTF',
                                            'BLEND',
                                            'MAYA',
                                        ].map((format) => (
                                            <button
                                                key={format}
                                                type="button"
                                                onClick={() =>
                                                    setSelectedFormat(format)
                                                }
                                                className="rounded bg-gray-700 p-1 text-white hover:bg-blue-600"
                                            >
                                                {format}
                                            </button>
                                        ))}
                                    </div>
                                </details>
                            </div>

                            <div>
                                <details className="rounded-lg border">
                                    <summary className="cursor-pointer bg-gray-100 p-2 font-semibold text-black">
                                        {polyCount}
                                    </summary>
                                    <div className="flex flex-col gap-1 p-2">
                                        {[
                                            '50',
                                            '100',
                                            '200',
                                            '500',
                                            '1000',
                                        ].map((count) => (
                                            <button
                                                key={count}
                                                type="button"
                                                onClick={() =>
                                                    setPolyCount(count)
                                                }
                                                className="rounded bg-gray-700 p-1 text-white hover:bg-blue-600"
                                            >
                                                {count}
                                            </button>
                                        ))}
                                    </div>
                                </details>
                            </div>

                            <div>
                                <details className="rounded-lg border">
                                    <summary className="cursor-pointer bg-gray-100 p-2 font-semibold text-black">
                                        {resolution}
                                    </summary>
                                    <div className="flex flex-col gap-1 p-2">
                                        {['1K', '2K', '4K', '8K'].map((res) => (
                                            <button
                                                key={res}
                                                type="button"
                                                onClick={() =>
                                                    setResolution(res)
                                                }
                                                className="rounded bg-gray-700 p-1 text-white hover:bg-blue-600"
                                            >
                                                {res}
                                            </button>
                                        ))}
                                    </div>
                                </details>
                            </div>
                        </div>

                        {/* Error / Loading / Success */}
                        {errorMsg && <p className="text-red-500">{errorMsg}</p>}
                        {uploading && (
                            <p className="text-yellow-300">Uploading...</p>
                        )}
                        {uploadSuccess && (
                            <p className="text-green-400">Upload successful!</p>
                        )}

                        {/* Submit Button */}
                        <div className="flex justify-center">
                            <button
                                type="submit"
                                className="cursor-pointer rounded-xl bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 p-2 text-white shadow-2xl shadow-white/30 disabled:opacity-50"
                                disabled={uploading}
                            >
                                {uploading ? 'Uploading …' : `Add ${assetType.charAt(0).toUpperCase() + assetType.slice(1)}`}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Publish;
