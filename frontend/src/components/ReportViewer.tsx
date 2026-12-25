import React from 'react';

interface ReportViewerProps {
    data: Record<string, unknown>;
}

const isSafeHttpUrl = (value: string): boolean => {
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
};

export const ReportViewer: React.FC<ReportViewerProps> = ({ data }) => {
    const renderValue = (value: unknown): React.ReactNode => {
        if (value === null) {
            return <span className="text-muted-foreground italic">null</span>;
        }

        if (value === undefined) {
            return (
                <span className="text-muted-foreground italic">undefined</span>
            );
        }

        if (typeof value === 'boolean') {
            return (
                <span
                    className={`font-medium ${
                        value ? 'text-success' : 'text-danger'
                    }`}
                >
                    {String(value)}
                </span>
            );
        }

        if (typeof value === 'number') {
            return <span className="font-mono text-primary">{value}</span>;
        }

        if (typeof value === 'string') {
            if (isSafeHttpUrl(value)) {
                return (
                    <a
                        href={value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-primary underline underline-offset-2 hover:text-primary-hover"
                    >
                        {value}
                    </a>
                );
            }

            return <span className="break-words text-foreground">{value}</span>;
        }

        if (Array.isArray(value)) {
            if (value.length === 0) {
                return <span className="text-muted-foreground italic">[]</span>;
            }

            return (
                <div className="ml-2 space-y-2 border-l-2 border-border pl-4">
                    {value.map((item, index) => (
                        <div key={index} className="py-1">
                            <span className="font-mono text-xs text-muted-foreground">
                                [{index}]
                            </span>

                            <div className="mt-1 min-w-0">
                                {renderValue(item)}
                            </div>
                        </div>
                    ))}
                </div>
            );
        }

        if (typeof value === 'object') {
            const entries = Object.entries(value as Record<string, unknown>);

            if (entries.length === 0) {
                return (
                    <span className="font-mono text-muted-foreground italic">
                        {'{}'}
                    </span>
                );
            }

            return (
                <div className="ml-2 space-y-2 border-l-2 border-border pl-4">
                    {entries.map(([objKey, objValue]) => (
                        <div key={objKey} className="py-1">
                            <div className="flex flex-wrap items-start gap-2">
                                <span className="text-sm font-medium break-all text-primary">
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

        return (
            <span className="break-words text-foreground">{String(value)}</span>
        );
    };

    const entries = Object.entries(data);

    if (entries.length === 0) {
        return (
            <div className="rounded-card border border-border bg-surface-muted p-6 text-center text-sm text-muted-foreground">
                No report data available.
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {entries.map(([key, value]) => (
                <section
                    key={key}
                    className="rounded-card border border-border bg-card p-4"
                >
                    <h3 className="mb-3 border-b border-border pb-2 font-sans text-base font-semibold text-foreground">
                        {key}
                    </h3>

                    <div className="min-w-0 text-sm">{renderValue(value)}</div>
                </section>
            ))}
        </div>
    );
};
