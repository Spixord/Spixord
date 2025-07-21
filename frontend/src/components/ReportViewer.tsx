import React from 'react';

export const ReportViewer: React.FC<{ data: Record<string, unknown> }> = ({
    data,
}) => {
    const renderValue = (value: unknown): React.ReactNode => {
        if (value === null) {
            return <span className="text-gray-500 italic">null</span>;
        }

        if (value === undefined) {
            return <span className="text-gray-500 italic">undefined</span>;
        }

        if (typeof value === 'boolean') {
            return (
                <span
                    className={`font-medium ${value ? 'text-green-600' : 'text-red-600'}`}
                >
                    {String(value)}
                </span>
            );
        }

        if (typeof value === 'number') {
            return <span className="font-mono text-blue-600">{value}</span>;
        }

        if (typeof value === 'string') {
            // Check if it looks like a URL
            if (value.startsWith('http') || value.startsWith('https')) {
                return (
                    <a
                        href={value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-words text-blue-500 underline hover:text-blue-700"
                    >
                        {value}
                    </a>
                );
            }
            return <span className="break-words text-gray-800">{value}</span>;
        }

        if (Array.isArray(value)) {
            if (value.length === 0) {
                return <span className="text-gray-500 italic">[]</span>;
            }

            return (
                <div className="ml-4">
                    {value.map((item, index) => (
                        <div
                            key={index}
                            className="border-l-2 border-gray-200 py-1 pl-4"
                        >
                            <span className="font-mono text-sm text-gray-500">
                                [{index}]
                            </span>
                            <div className="ml-2">{renderValue(item)}</div>
                        </div>
                    ))}
                </div>
            );
        }

        if (typeof value === 'object' && value !== null) {
            const obj = value as Record<string, unknown>;
            const entries = Object.entries(obj);

            if (entries.length === 0) {
                return <span className="text-gray-500 italic">{}</span>;
            }

            return (
                <div className="ml-4">
                    {entries.map(([objKey, objValue]) => (
                        <div
                            key={objKey}
                            className="border-l-2 border-gray-200 py-2 pl-4"
                        >
                            <div className="flex items-start gap-2">
                                <span className="min-w-0 text-sm font-medium break-words text-purple-600">
                                    {objKey}:
                                </span>
                                <div className="min-w-0 flex-1">
                                    {renderValue(objValue)}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            );
        }

        return <span className="text-gray-600">{String(value)}</span>;
    };

    return (
        <div className="space-y-4">
            {Object.entries(data).map(([key, value]) => (
                <div key={key} className="rounded-lg bg-gray-50 p-4">
                    <h3 className="mb-3 border-b border-gray-200 pb-2 text-lg font-semibold text-gray-800">
                        {key}
                    </h3>
                    <div className="text-sm">{renderValue(value)}</div>
                </div>
            ))}
        </div>
    );
};
