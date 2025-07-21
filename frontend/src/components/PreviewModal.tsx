import React, { useEffect, useRef, useState } from 'react';

type Props = {
    modelUrl: string;
    onClose: () => void;
};

export default function PreviewModal({ modelUrl, onClose }: Props) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Configuration
    const editorHost = 'http://localhost:4200'; // Your Angular editor URL
    const src = `${editorHost}/preview?modelUrl=${encodeURIComponent(modelUrl)}`;

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            // Security: Check origin
            if (event.origin !== editorHost) return;

            switch (event.data.type) {
                case 'MODEL_LOADED':
                    setIsLoading(false);
                    setError(null);
                    break;
                case 'MODEL_ERROR':
                    setIsLoading(false);
                    setError(event.data.error || 'Failed to load model');
                    break;
            }
        };

        window.addEventListener('message', handleMessage);

        // Send model URL to iframe after it loads
        const handleIframeLoad = () => {
            if (iframeRef.current?.contentWindow) {
                // Wait a bit for the Angular app to initialize
                setTimeout(() => {
                    iframeRef.current?.contentWindow?.postMessage(
                        {
                            type: 'LOAD_MODEL',
                            modelUrl: modelUrl,
                        },
                        editorHost
                    );
                }, 1000);
            }
        };

        const iframe = iframeRef.current;
        if (iframe) {
            iframe.addEventListener('load', handleIframeLoad);
        }

        return () => {
            window.removeEventListener('message', handleMessage);
            if (iframe) {
                iframe.removeEventListener('load', handleIframeLoad);
            }
        };
    }, [modelUrl, editorHost]);

    const handleClose = () => {
        setIsLoading(true);
        setError(null);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="relative h-[80vh] w-[80vw] overflow-hidden rounded-lg bg-white">
                {/* Close Button */}
                <button
                    onClick={handleClose}
                    className="absolute top-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-2xl text-white backdrop-blur-sm hover:bg-black/40"
                >
                    &times;
                </button>

                {/* Loading Overlay */}
                {isLoading && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-900">
                        <div className="text-center text-white">
                            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-white"></div>
                            <p>Loading 3D Model Preview...</p>
                            <p className="mt-2 text-sm text-gray-400">
                                Initializing editor...
                            </p>
                        </div>
                    </div>
                )}

                {/* Error Overlay */}
                {error && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-900">
                        <div className="max-w-md p-6 text-center text-white">
                            <div className="mb-4 text-6xl text-red-400">⚠</div>
                            <h2 className="mb-2 text-xl font-bold">
                                Preview Failed
                            </h2>
                            <p className="mb-4 text-gray-300">{error}</p>
                            <button
                                onClick={() => {
                                    setError(null);
                                    setIsLoading(true);
                                    // Reload iframe
                                    if (iframeRef.current) {
                                        iframeRef.current.src = src;
                                    }
                                }}
                                className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                            >
                                Retry
                            </button>
                        </div>
                    </div>
                )}

                {/* Model Info Header */}
                <div className="absolute top-2 left-2 z-10 max-w-[60%]">
                    <div className="rounded bg-black/20 px-3 py-1 backdrop-blur-sm">
                        <p className="text-sm font-medium text-white">
                            3D Model Preview
                        </p>
                        <p className="truncate text-xs text-gray-300">
                            {
                                decodeURIComponent(modelUrl)
                                    .split('/')
                                    .pop()
                                    ?.split('?')[0]
                            }
                        </p>
                    </div>
                </div>

                {/* Iframe */}
                <iframe
                    ref={iframeRef}
                    src={src}
                    className="h-full w-full border-none"
                    title="3D Model Preview"
                    allow="web-share"
                />
            </div>
        </div>
    );
}
