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
    onComplete: (fileUrl: string) => void;
    maxSizeMB?: number;
}

export const FileUpload: React.FC<FileUploadProps> = ({
    label,
    accept,
    onUpload,
    onComplete,
    maxSizeMB = 10,
}) => {
    const [error, setError] = useState<string | null>(null);
    const [fileSelected, setFileSelected] = useState<boolean>(false);
    const [fileName, setFileName] = useState<string | null>(null);
    const [fileType, setFileType] = useState<string | null>(null);
    const [fileSize, setFileSize] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState<number | null>(null);
    const { enqueueSnackbar } = useSnackbar();

    const renderFileIcon = () => {
        if (!fileType)
            return (
                <DefaultIcon
                    classname={'dark:fill-neutral-100'}
                    width={'20px'}
                />
            );

        // Check common MIME types or file extensions.
        if (fileType === 'application/pdf') return <PDFIcon width={'20px'} />;
        // if (fileType === 'image/svg+xml') return <SVGIcon />;
        if (fileType.startsWith('image/jpeg'))
            return (
                <ImageIcon classname={'dark:fill-neutral-100'} width={'20px'} />
            );
        if (fileType.startsWith('image/png'))
            return (
                <ImageIcon classname={'dark:fill-neutral-100'} width={'20px'} />
            );
        // Add additional conditions as needed.

        return (
            <DefaultIcon classname={'dark:fill-neutral-100'} width={'20px'} />
        );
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
            onComplete(fileUrl);
            // Optionally, reset progress after a brief delay
            setTimeout(() => setUploadProgress(null), 500);
        } catch (err) {
            enqueueSnackbar('An error occurred: ' + error, {
                variant: 'error',
            });
            setError('File upload failed.');
            setUploadProgress(null);
        }
    };

    // Remove the file and reset state
    const handleRemoveFile = () => {
        setFileSelected(false);
        setError(null);
        setUploadProgress(null);
    };

    return (
        <div>
            <div className="mt-3 mb-2 font-bold dark:font-normal dark:text-neutral-500">
                {label}
            </div>

            {!fileSelected ? (
                <div className="flex w-full items-center justify-center">
                    <label
                        htmlFor="dropzone-file"
                        className="flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-neutral-300 hover:bg-neutral-100 dark:border-neutral-600 dark:hover:border-neutral-500 dark:hover:bg-neutral-800"
                    >
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <svg
                                className="mb-4 h-8 w-8 text-neutral-500 dark:text-neutral-400"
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
                            <p className="mb-2 text-sm text-neutral-500 dark:text-neutral-400">
                                <span className="font-semibold">
                                    Click to upload
                                </span>{' '}
                                or drag and drop
                            </p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                                Accepted: {accept.replace(/,/g, ', ')} (Max:{' '}
                                {maxSizeMB}MB)
                            </p>
                        </div>
                        <input
                            id="dropzone-file"
                            type="file"
                            className="hidden"
                            accept={accept}
                            onChange={handleFileChange}
                        />
                    </label>
                </div>
            ) : (
                <div
                    className={
                        'flex space-x-3 rounded-md border border-neutral-200 px-4 py-2 dark:border-neutral-700'
                    }
                >
                    <div
                        className={
                            'flex h-12 w-12 flex-none items-start justify-center rounded-md border border-neutral-200 p-3 dark:border-neutral-700'
                        }
                    >
                        {renderFileIcon()}
                    </div>
                    <div className={'flex-grow'}>
                        <div className="flex w-full items-start">
                            <div className={'text-ellipsis'}>
                                <p className="font-bold dark:text-neutral-100">
                                    {fileName}
                                </p>
                                <p className="text-sm dark:text-neutral-400">
                                    {fileSize} MB
                                </p>
                            </div>
                            <button
                                onClick={handleRemoveFile}
                                className="ml-auto text-sm hover:cursor-pointer"
                            >
                                <Cross
                                    width={'24px'}
                                    classname={'dark:fill-neutral-100'}
                                />
                            </button>
                        </div>
                        {uploadProgress !== null && (
                            <div className="mt-3 w-full">
                                <div className="h-3 w-full overflow-hidden rounded-md">
                                    <div
                                        className="flex h-full items-center justify-center bg-neutral-900 py-1 text-xs text-neutral-100 transition-all duration-300 dark:bg-neutral-100 dark:text-neutral-900"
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
