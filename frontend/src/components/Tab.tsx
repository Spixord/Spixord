import React from 'react';

interface TabProps {
    text: string;
    icon?: React.ReactNode;
    isActive: boolean;
    onClick: () => void;
    className?: string;
}

export const Tab: React.FC<TabProps> = ({
    text,
    icon,
    isActive,
    onClick,
    className = '',
}) => {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={onClick}
            className={`relative mr-2 flex shrink-0 items-center gap-2 border-b-2 px-4 py-4 font-sans text-sm font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none ${
                isActive
                    ? 'border-primary bg-surface-muted text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-border-strong hover:text-foreground'
            } ${className} `}
        >
            {icon && <span className="shrink-0">{icon}</span>}
            <span>{text}</span>
        </button>
    );
};
