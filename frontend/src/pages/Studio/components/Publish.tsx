import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { Heading } from '@components/Heading';
import InputField from '@components/InputField';
import SelectField from '@components/SelectField';
import { Button } from '@components/Button';
import {
    completeAssetUpload,
    generateAssetUploadUrls,
} from '@graphql/mutations/UploadAssetMutation';

type AssetTypeKey = 'model' | 'texture' | 'hdri' | 'rig';

interface FormState {
    title: string;
    description: string;
    format: string;
    polyCount: string;
    uvStatus: string;
    category: string;
    resolution: string;
    textureType: string;
    dynamicRange: string;
    environmentType: string;
    rigType: string;
    boneCount: string;
}

interface MetaField {
    key: Exclude<keyof FormState, 'title' | 'description'>;
    label: string;
    required?: boolean;
    // No options means a numeric input
    options?: string[];
}

interface AssetTypeConfig {
    label: string;
    accept: string;
    fields: MetaField[];
}

const EMPTY_FORM: FormState = {
    title: '',
    description: '',
    format: '',
    polyCount: '',
    uvStatus: '',
    category: '',
    resolution: '',
    textureType: '',
    dynamicRange: '',
    environmentType: '',
    rigType: '',
    boneCount: '',
};

const CATEGORIES = [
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
];

const ASSET_TYPES: Record<AssetTypeKey, AssetTypeConfig> = {
    model: {
        label: '3D Model',
        accept: '.obj,.fbx,.gltf,.glb,.blend,.dae,.x3d,.max,.ma,.mb',
        fields: [
            {
                key: 'format',
                label: 'Format',
                required: true,
                options: [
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
                ],
            },
            { key: 'polyCount', label: 'Polygon Count', required: true },
            {
                key: 'uvStatus',
                label: 'UV Mapping',
                options: ['Unwrapped', 'Overlapping', 'None'],
            },
            { key: 'category', label: 'Category', options: CATEGORIES },
        ],
    },
    texture: {
        label: 'Texture',
        accept: '.jpg,.jpeg,.png,.gif,.webp,.tga,.bmp,.tiff,.tif',
        fields: [
            {
                key: 'format',
                label: 'Format',
                required: true,
                options: ['JPG', 'PNG', 'TIFF', 'TGA', 'EXR', 'BMP'],
            },
            {
                key: 'resolution',
                label: 'Resolution',
                required: true,
                options: [
                    '512x512',
                    '1K (1024x1024)',
                    '2K (2048x2048)',
                    '4K (4096x4096)',
                    '8K (8192x8192)',
                ],
            },
            {
                key: 'textureType',
                label: 'Texture Type',
                options: [
                    'Diffuse/Albedo',
                    'Normal',
                    'Roughness',
                    'Metallic',
                    'AO (Ambient Occlusion)',
                    'Displacement',
                    'Emissive',
                    'PBR Set',
                ],
            },
        ],
    },
    hdri: {
        label: 'HDRI',
        accept: '.hdr,.exr',
        fields: [
            {
                key: 'format',
                label: 'Format',
                required: true,
                options: ['HDR', 'EXR'],
            },
            {
                key: 'resolution',
                label: 'Resolution',
                required: true,
                options: ['2K', '4K', '8K', '12K', '16K'],
            },
            {
                key: 'dynamicRange',
                label: 'Dynamic Range',
                options: ['Standard (8-bit)', 'High (16-bit)', 'Full (32-bit)'],
            },
            {
                key: 'environmentType',
                label: 'Environment Type',
                options: [
                    'Indoor',
                    'Outdoor',
                    'Studio',
                    'Natural',
                    'Urban',
                    'Abstract',
                ],
            },
        ],
    },
    rig: {
        label: 'Rig',
        accept: '.rig,.chr,.fbx',
        fields: [
            {
                key: 'format',
                label: 'Format',
                required: true,
                options: ['FBX', 'RIG', 'CHR', 'BVH', 'ANIM'],
            },
            {
                key: 'rigType',
                label: 'Rig Type',
                options: [
                    'Biped',
                    'Quadruped',
                    'Creature',
                    'Facial',
                    'Vehicle',
                    'Props',
                    'Custom',
                ],
            },
            {
                key: 'boneCount',
                label: 'Bone Count',
                options: [
                    'Simple (< 50)',
                    'Standard (50-100)',
                    'Complex (100-200)',
                    'Advanced (> 200)',
                ],
            },
        ],
    },
};

const ASSET_TYPE_KEYS = Object.keys(ASSET_TYPES) as AssetTypeKey[];

const labelClass = 'mt-3 mb-2 font-sans text-sm font-medium text-foreground';

const opt = (value: string) => value || undefined;

const contentTypeOf = (file: File) => file.type || 'application/octet-stream';

// LocalStack is reachable from the browser at 127.0.0.1, not "localstack"
const fixUrl = (url: string) =>
    url.replace('://localstack:4566', '://127.0.0.1:4566');

const putFile = async (file: File, url: string) => {
    const res = await fetch(fixUrl(url), {
        method: 'PUT',
        headers: { 'Content-Type': contentTypeOf(file) },
        body: file,
    });
    if (!res.ok) throw new Error(`Failed to upload ${file.name}`);
};

const Publish: React.FC = () => {
    const navigate = useNavigate();
    const { enqueueSnackbar } = useSnackbar();

    const [assetType, setAssetType] = useState<AssetTypeKey>('model');
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [tags, setTags] = useState<string[]>([]);
    const [tagInput, setTagInput] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [primaryIndex, setPrimaryIndex] = useState(0);
    const [preview, setPreview] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    const config = ASSET_TYPES[assetType];

    const setField =
        (field: keyof FormState) =>
        (
            e: React.ChangeEvent<
                HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
            >
        ) =>
            setForm((prev) => ({ ...prev, [field]: e.target.value }));

    const changeAssetType = (type: AssetTypeKey) => {
        setAssetType(type);
        setForm((prev) => ({
            ...EMPTY_FORM,
            title: prev.title,
            description: prev.description,
        }));
        setFiles([]);
        setPrimaryIndex(0);
    };

    const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFiles(Array.from(e.target.files ?? []));
        setPrimaryIndex(0);
    };

    const addTag = () => {
        const tag = tagInput.trim();
        if (tag && !tags.includes(tag)) setTags((prev) => [...prev, tag]);
        setTagInput('');
    };

    const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addTag();
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!preview || uploading) return;

        setUploading(true);
        const fail = (message: string) => {
            enqueueSnackbar(message, { variant: 'error' });
            setUploading(false);
        };

        generateAssetUploadUrls(
            {
                title: form.title.trim(),
                description: form.description.trim(),
                assetType,
                tags,
                format: form.format,
                polyCount: form.polyCount || undefined,
                uvStatus: opt(form.uvStatus),
                category: opt(form.category),
                resolution: opt(form.resolution),
                textureType: opt(form.textureType),
                dynamicRange: opt(form.dynamicRange),
                environmentType: opt(form.environmentType),
                rigType: opt(form.rigType),
                boneCount: opt(form.boneCount),
                files: files.map((file, i) => ({
                    filename: file.name,
                    contentType: contentTypeOf(file),
                    size: file.size,
                    isPrimary: i === primaryIndex,
                    purpose: assetType,
                })),
                previewImage: {
                    filename: preview.name,
                    contentType: contentTypeOf(preview),
                    size: preview.size,
                    isPrimary: true,
                    purpose: 'preview',
                },
            },
            async (response) => {
                const payload = response.generateAssetUploadUrls;
                const urls = (payload?.uploadUrls ?? []).filter(
                    (u): u is string => typeof u === 'string'
                );

                if (
                    !payload ||
                    payload.error ||
                    !payload.assetId ||
                    !payload.previewUploadUrl ||
                    urls.length !== files.length
                ) {
                    return fail(payload?.error ?? 'Could not start upload.');
                }

                try {
                    await Promise.all([
                        ...files.map((file, i) => putFile(file, urls[i])),
                        putFile(preview, payload.previewUploadUrl),
                    ]);
                } catch (err) {
                    return fail(
                        err instanceof Error ? err.message : 'Upload failed.'
                    );
                }

                completeAssetUpload(
                    payload.assetId,
                    (res) => {
                        const result = res.completeAssetUpload;
                        if (!result || result.error) {
                            return fail(
                                result?.error ?? 'Could not finalize upload.'
                            );
                        }
                        enqueueSnackbar('Asset uploaded successfully.', {
                            variant: 'success',
                        });
                        navigate('/studio');
                    },
                    (err) => fail(err.message)
                );
            },
            (err) => fail(err.message)
        );
    };

    return (
        <div className="mx-auto w-full max-w-4xl p-8">
            <Heading
                text="Upload Asset"
                level={1}
                variant="page"
                className="mb-6"
            />

            <form
                onSubmit={handleSubmit}
                className="spx-card flex flex-col gap-4 p-6"
            >
                <InputField
                    id="asset-title"
                    label="Title"
                    type="text"
                    required
                    maxLength={200}
                    placeholder="Enter asset title"
                    value={form.title}
                    onChange={setField('title')}
                />

                <div className="flex flex-col">
                    <label htmlFor="asset-description" className={labelClass}>
                        Description (optional)
                    </label>
                    <textarea
                        id="asset-description"
                        rows={4}
                        placeholder="Enter a short description"
                        value={form.description}
                        onChange={setField('description')}
                        className="spx-input h-auto resize-none py-2.5"
                    />
                </div>

                <div>
                    <div className="flex items-end gap-2">
                        <InputField
                            id="asset-tags"
                            label="Tags (optional)"
                            type="text"
                            className="flex-1"
                            placeholder="Type a tag and press Enter"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={handleTagKeyDown}
                        />
                        <Button
                            text="Add"
                            onClick={addTag}
                            className="mb-0.5"
                        />
                    </div>
                    {tags.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-2">
                            {tags.map((tag) => (
                                <li
                                    key={tag}
                                    className="flex items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1 text-sm text-foreground"
                                >
                                    {tag}
                                    <button
                                        type="button"
                                        aria-label={`Remove tag ${tag}`}
                                        onClick={() =>
                                            setTags((prev) =>
                                                prev.filter((t) => t !== tag)
                                            )
                                        }
                                        className="text-muted-foreground transition-colors hover:text-danger"
                                    >
                                        &times;
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <fieldset>
                    <legend className={labelClass}>Asset Type</legend>
                    <div className="flex flex-wrap gap-6">
                        {ASSET_TYPE_KEYS.map((key) => (
                            <label
                                key={key}
                                className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
                            >
                                <input
                                    type="radio"
                                    name="asset-type"
                                    value={key}
                                    checked={assetType === key}
                                    onChange={() => changeAssetType(key)}
                                    className="h-4 w-4 accent-primary"
                                />
                                {ASSET_TYPES[key].label}
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div>
                    <p className={labelClass}>{config.label} Files *</p>
                    <label
                        htmlFor="asset-files"
                        className="flex h-40 cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed border-input bg-surface-raised transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-border-strong hover:bg-surface-muted"
                    >
                        <svg
                            className="mb-3 h-8 w-8 text-muted-foreground"
                            aria-hidden="true"
                            fill="none"
                            viewBox="0 0 20 16"
                        >
                            <path
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
                            />
                        </svg>
                        <span className="text-sm font-semibold text-foreground">
                            Click to upload
                        </span>
                        <span className="mt-1 text-xs text-muted-foreground">
                            Accepted: {config.accept.replace(/,/g, ', ')}
                        </span>
                        <input
                            // Remounting clears the selection when the type changes
                            key={assetType}
                            id="asset-files"
                            type="file"
                            multiple
                            required
                            accept={config.accept}
                            onChange={handleFilesChange}
                            className="sr-only"
                        />
                    </label>
                </div>

                {files.length > 0 && (
                    <fieldset className="rounded-control border border-border bg-surface-muted p-4">
                        <legend className="px-1 text-sm font-medium text-foreground">
                            Choose the primary file
                        </legend>
                        <ul className="space-y-1">
                            {files.map((file, i) => (
                                <li key={file.name}>
                                    <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-surface">
                                        <input
                                            type="radio"
                                            name="primary-file"
                                            checked={primaryIndex === i}
                                            onChange={() => setPrimaryIndex(i)}
                                            className="accent-primary"
                                        />
                                        <span className="min-w-0 flex-1 truncate">
                                            {file.name}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {(
                                                file.size /
                                                (1024 * 1024)
                                            ).toFixed(2)}{' '}
                                            MB
                                        </span>
                                    </label>
                                </li>
                            ))}
                        </ul>
                    </fieldset>
                )}

                <div>
                    <label htmlFor="asset-preview" className={labelClass}>
                        Preview Image *
                    </label>
                    <input
                        id="asset-preview"
                        type="file"
                        accept="image/*"
                        required
                        onChange={(e) =>
                            setPreview(e.target.files?.[0] ?? null)
                        }
                        className="w-full rounded-control border border-input bg-surface px-3 py-2 text-sm text-foreground file:mr-4 file:rounded-control file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary-foreground hover:file:bg-primary-hover"
                    />
                </div>

                <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                    {config.fields.map(({ key, label, options, required }) =>
                        options ? (
                            <SelectField
                                key={key}
                                id={`asset-${key}`}
                                label={label}
                                value={form[key]}
                                onChange={setField(key)}
                                options={options}
                                placeholder={`Select ${label}`}
                                required={required}
                            />
                        ) : (
                            <InputField
                                key={key}
                                id={`asset-${key}`}
                                label={label}
                                type="number"
                                min={1}
                                value={form[key]}
                                onChange={setField(key)}
                                required={required}
                            />
                        )
                    )}
                </div>

                <div className="flex justify-end pt-2">
                    <Button
                        type="submit"
                        disabled={uploading}
                        text={
                            uploading
                                ? 'Uploading...'
                                : `Upload ${config.label}`
                        }
                    />
                </div>
            </form>
        </div>
    );
};

export default Publish;
