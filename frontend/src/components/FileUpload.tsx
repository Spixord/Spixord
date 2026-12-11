import React, { useState } from 'react';
import { useSnackbar } from 'notistack';
import PDFIcon from '@assets/svg/pdf';
import Cross from '@assets/svg/cross';
import DefaultIcon from '@assets/svg/default';
import ImageIcon from '@assets/svg/png';

interface FileUploadProps {
    label: string;
    accept: string;
    onUpload: (
        file: File,
        updateProgress: (progress: number) => void
    ) => Promise<string>;
    onComplete: (fileUrl: string, file: File) => void;
    onRemove?: () => void;
    uploadedFile?: Pick<File, 'name' | 'type' | 'size'> | null;
    maxSizeMB?: number;
}

export const FileUpload: React.FC<FileUploadProps> = ({
    label,
    accept,
    onUpload,
    onComplete,
    onRemove,
    uploadedFile,
    maxSizeMB = 10,
}) => {
    const [error, setError] = useState<string | null>(null);
    const [fileSelected, setFileSelected] = useState<boolean>(false);
    const [fileName, setFileName] = useState<string | null>(null);
    const [fileType, setFileType] = useState<string | null>(null);
    const [fileSize, setFileSize] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState<number | null>(null);

    const inputId = React.useId();
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const displayFileName = uploadedFile?.name ?? fileName;
    const displayFileType = uploadedFile?.type ?? fileType;

    const displayFileSize = uploadedFile
        ? (uploadedFile.size / (1024 * 1024)).toFixed(2)
        : fileSize;

    const isFileVisible = fileSelected || !!uploadedFile;

    const { enqueueSnackbar } = useSnackbar();

    const renderFileIcon = (type: string | null) => {
        if (!type) {
            return <DefaultIcon width="20px" />;
        }

        if (type === 'application/pdf') {
            return <PDFIcon width="20px" />;
        }

        if (type.startsWith('image/jpeg') || type.startsWith('image/png')) {
            return <ImageIcon width="20px" />;
        }

        return <DefaultIcon width="20px" />;
    };

    // Handle file change and validation
    const handleFileChange = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const file = event.target.files?.[0] || null;

        if (!file) return;

        if (file.size > maxSizeMB * 1024 * 1024) {
            setError(`File size exceeds ${maxSizeMB}MB limit.`);
            setFileSelected(false);

            event.target.value = '';
            return;
        }

        setError(null);
        setFileName(file.name);
        setFileType(file.type);

        const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);

        setFileSize(sizeInMB);
        setFileSelected(true);

        try {
            setUploadProgress(0);
            const fileUrl = await onUpload(file, (progress) =>
                setUploadProgress(progress)
            );
            // When upload is complete, call the parent's onComplete handler
            onComplete(fileUrl, file);
            // Optionally, reset progress after a brief delay
            setTimeout(() => setUploadProgress(null), 500);
        } catch (err) {
            enqueueSnackbar(
                err instanceof Error
                    ? err.message
                    : 'An error occurred during upload.',
                { variant: 'error' }
            );

            setError('File upload failed.');
            setFileSelected(false);
            setFileName(null);
            setFileType(null);
            setFileSize(null);
            setUploadProgress(null);

            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    // Remove the file and reset state
    const handleRemoveFile = () => {
        setFileSelected(false);
        setError(null);
        setFileName(null);
        setFileType(null);
        setFileSize(null);
        setUploadProgress(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        onRemove?.();
    };

    return (
        <div>
            <div className="mt-3 mb-2 font-medium text-foreground">{label}</div>

            {!isFileVisible ? (
                <div className="flex w-full items-center justify-center">
                    <label
                        htmlFor={inputId}
                        className="flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-card border-2 border-dashed border-input bg-surface-raised transition-colors hover:border-border-strong hover:bg-surface-muted"
                    >
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <svg
                                className="mb-4 h-8 w-8 text-muted-foreground"
                                aria-hidden="true"
                                xmlns="http://www.w3.org/2000/svg"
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
                            <p className="mb-2 text-sm text-muted-foreground">
                                <span className="font-semibold text-foreground">
                                    Click to upload
                                </span>{' '}
                                or drag and drop
                            </p>

                            <p className="text-xs text-muted-foreground">
                                Accepted: {accept.replace(/,/g, ', ')} (Max:{' '}
                                {maxSizeMB}MB)
                            </p>
                        </div>
                        <input
                            ref={fileInputRef}
                            id={inputId}
                            type="file"
                            className="hidden"
                            accept={accept}
                            onChange={handleFileChange}
                        />
                    </label>
                </div>
            ) : (
                <div className="flex space-x-3 rounded-card border border-border bg-card px-4 py-3">
                    <div className="flex h-12 w-12 flex-none items-start justify-center rounded-control border border-border bg-surface-muted p-3">
                        {renderFileIcon(displayFileType)}
                    </div>
                    <div className={'grow'}>
                        <div className="flex w-full items-start">
                            <div className={'text-ellipsis'}>
                                <p className="font-semibold text-foreground">
                                    {displayFileName}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {displayFileSize} MB
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleRemoveFile}
                                disabled={uploadProgress !== null}
                                aria-label="Remove uploaded file"
                                className="ml-auto text-sm transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Cross width="24px" />
                            </button>
                        </div>
                        {uploadProgress !== null && (
                            <div className="mt-3 w-full">
                                <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                                    <div
                                        className="flex h-full items-center justify-center rounded-full bg-primary py-1 text-xs font-medium text-primary-foreground transition-all duration-300"
                                        style={{ width: `${uploadProgress}%` }}
                                    >
                                        {uploadProgress}%
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
