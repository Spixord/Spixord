import React, { type ButtonHTMLAttributes } from 'react';

interface VerticalTabProps extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'children'
> {
    text: string;
    icon?: React.ReactNode;
    isActive: boolean;
    onClick: () => void;
    className?: string;
}

export const VerticalTab: React.FC<VerticalTabProps> = ({
    text,
    icon,
    isActive,
    onClick,
    className = '',
    type = 'button',
    ...buttonProps
}) => {
    return (
        <button
            type={type}
            onClick={onClick}
            aria-current={isActive ? 'page' : undefined}
            className={`flex w-full items-center gap-2 rounded-r-control border-l-2 px-3 py-2 text-left font-sans text-sm transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                isActive
                    ? 'border-primary bg-surface-muted font-semibold text-foreground'
                    : 'border-transparent text-muted-foreground hover:bg-surface-muted hover:text-foreground'
            } ${className} `}
            {...buttonProps}
        >
            {icon && <span className="flex shrink-0 items-center">{icon}</span>}

            <span className="min-w-0 truncate">{text}</span>
        </button>
    );
};
