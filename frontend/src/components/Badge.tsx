import React from 'react';

type BadgeProps = {
    text?: string;
    icon?: React.ReactNode;
    variant: 'error' | 'warning' | 'info' | 'success' | 'default';
    className?: string;
    isBordered?: boolean;
    onClick?: () => void;
};

const variantClasses: Record<
    BadgeProps['variant'],
    { bg: string; text: string; border: string }
> = {
    error: { bg: 'bg-red-500', text: 'text-red-500', border: 'border-red-500' },
    warning: {
        bg: 'bg-orange-500',
        text: 'text-orange-500',
        border: 'border-orange-500',
    },
    info: {
        bg: 'bg-blue-500',
        text: 'text-blue-500',
        border: 'border-blue-500',
    },
    success: {
        bg: 'bg-green-500',
        text: 'text-green-500',
        border: 'border-green-500',
    },
    default: {
        bg: 'bg-gray-500',
        text: 'text-gray-500',
        border: 'border-gray-500',
    },
};

const Badge: React.FC<BadgeProps> = ({
    text,
    icon,
    variant,
    className,
    isBordered,
    onClick,
}) => {
    const { bg, text: textColor, border } = variantClasses[variant];

    return (
        <span
            data-testid="badge"
            className={`flex items-center rounded-full px-3 py-0.5 font-medium ${isBordered ? `border ${border} ${textColor}` : `${bg} text-white`} ${className}`}
            onClick={onClick}
        >
            {icon && <span className="mr-2">{icon}</span>}
            {text && <span>{text}</span>}
        </span>
    );
};

export default Badge;
