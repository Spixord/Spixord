import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

interface PreviewModalProps {
    modelUrl: string;
    onClose: () => void;
    editorUrl?: string;
}

interface PreviewMessage {
    type: string;
    error?: unknown;
}

const DEFAULT_EDITOR_URL = 'http://localhost:4200';

export default function PreviewModal({
    modelUrl,
    onClose,
    editorUrl = DEFAULT_EDITOR_URL,
}: PreviewModalProps) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const messageTimeoutRef = useRef<number | null>(null);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    const editorOrigin = useMemo(() => new URL(editorUrl).origin, [editorUrl]);

    const src = useMemo(() => {
        const url = new URL('/preview', editorUrl);
        url.searchParams.set('modelUrl', modelUrl);
        return url.toString();
    }, [editorUrl, modelUrl]);

    const modelName = useMemo(() => {
        try {
            const url = new URL(modelUrl);
            const filename = url.pathname.split('/').pop() || '3D Model';
            return decodeURIComponent(filename);
        } catch {
            return '3D Model';
        }
    }, [modelUrl]);

    const handleMessage = useCallback(
        (event: MessageEvent<unknown>) => {
            if (event.origin !== editorOrigin) return;

            if (event.source !== iframeRef.current?.contentWindow) return;

            if (
                typeof event.data !== 'object' ||
                event.data === null ||
                !('type' in event.data)
            ) {
                return;
            }

            const message = event.data as PreviewMessage;

            switch (message.type) {
                case 'MODEL_LOADED':
                    setIsLoading(false);
                    setError(null);
                    break;

                case 'MODEL_ERROR':
                    setIsLoading(false);
                    setError(
                        typeof message.error === 'string'
                            ? message.error
                            : 'Failed to load model.'
                    );
                    break;
            }
        },
        [editorOrigin]
    );

    useEffect(() => {
        window.addEventListener('message', handleMessage);

        return () => {
            window.removeEventListener('message', handleMessage);

            if (messageTimeoutRef.current !== null) {
                window.clearTimeout(messageTimeoutRef.current);
            }
        };
    }, [handleMessage]);

    useEffect(() => {
        setIsLoading(true);
        setError(null);
    }, [modelUrl]);

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        closeButtonRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose]);

    const handleIframeLoad = () => {
        setIsLoading(true);
        setError(null);

        if (messageTimeoutRef.current !== null) {
            window.clearTimeout(messageTimeoutRef.current);
        }

        // Retains the existing initialization delay for the Angular editor.
        messageTimeoutRef.current = window.setTimeout(() => {
            iframeRef.current?.contentWindow?.postMessage(
                {
                    type: 'LOAD_MODEL',
                    modelUrl,
                },
                editorOrigin
            );
        }, 1000);
    };

    const handleRetry = () => {
        setError(null);
        setIsLoading(true);

        if (messageTimeoutRef.current !== null) {
            window.clearTimeout(messageTimeoutRef.current);
            messageTimeoutRef.current = null;
        }

        setReloadKey((previous) => previous + 1);
    };

    const handleClose = () => {
        if (messageTimeoutRef.current !== null) {
            window.clearTimeout(messageTimeoutRef.current);
            messageTimeoutRef.current = null;
        }

        setIsLoading(true);
        setError(null);
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            role="presentation"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="3D Model Preview"
                className="relative h-[85vh] w-[90vw] max-w-7xl overflow-hidden rounded-card border border-border bg-surface-raised shadow-xl"
            >
                <div className="absolute top-3 left-3 z-30 max-w-[65%] rounded-lg border border-white/10 bg-neutral-950/75 px-3 py-2 text-neutral-50 backdrop-blur-md">
                    <p className="text-sm font-medium">3D Model Preview</p>

                    <p className="truncate text-xs text-neutral-300">
                        {modelName}
                    </p>
                </div>

                <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={handleClose}
                    aria-label="Close preview"
                    className="absolute top-3 right-3 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-neutral-950/75 text-xl text-neutral-100 backdrop-blur-md transition-colors hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    &times;
                </button>

                <iframe
                    key={reloadKey}
                    ref={iframeRef}
                    src={src}
                    onLoad={handleIframeLoad}
                    className="h-full w-full border-0 bg-neutral-950"
                    title="3D Model Preview"
                    allow="fullscreen"
                />

                {isLoading && !error && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-neutral-950 text-neutral-100">
                        <div className="text-center">
                            <div
                                className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-neutral-700 border-t-primary"
                                aria-hidden="true"
                            />

                            <p className="font-medium">
                                Loading 3D Model Preview...
                            </p>

                            <p className="mt-2 text-sm text-neutral-400">
                                Initializing editor...
                            </p>
                        </div>
                    </div>
                )}

                {error && (
                    <div
                        className="absolute inset-0 z-20 flex items-center justify-center bg-surface-raised px-6 py-10 text-center"
                        role="alert"
                    >
                        <div className="max-w-md">
                            <div className="mb-4 text-5xl text-danger">!</div>

                            <h2 className="mb-2 text-xl font-semibold text-foreground">
                                Preview Failed
                            </h2>

                            <p className="mb-6 text-sm break-words text-muted-foreground">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={handleRetry}
                                className="rounded-control bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                            >
                                Retry
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
