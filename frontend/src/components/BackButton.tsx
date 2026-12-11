import React from 'react';
import { motion } from 'framer-motion';

interface BackButtonProps {
    onClick?: () => void;
    fallbackUrl?: string;
    label?: string;
    className?: string;
    baseClass?: string;
    disabled?: boolean;
    showLabel?: boolean;
}

const BackButton: React.FC<BackButtonProps> = ({
    onClick,
    fallbackUrl = '/',
    label = 'Back',
    className = '',
    baseClass = '',
    disabled = false,
    showLabel = true,
}) => {
    // Arrow left icon SVG
    const ArrowLeftIcon = () => (
        <svg
            className={`w-5 shrink-0 fill-current ${className}`}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 -960 960 960"
            aria-hidden="true"
            focusable="false"
        >
            <path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" />
        </svg>
    );

    // Handle back navigation
    const handleBack = () => {
        if (onClick) {
            onClick();
            return;
        }

        // Check if there's history to go back to
        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = fallbackUrl;
        }
    };

    return (
        <motion.button
            type="button"
            onClick={handleBack}
            disabled={disabled}
            className={`m-4 inline-flex items-center gap-1 rounded-md p-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${baseClass}`}
            whileHover={!disabled ? { scale: 1.02 } : undefined}
            whileTap={!disabled ? { scale: 0.98 } : undefined}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
        >
            <ArrowLeftIcon />
            {showLabel && <span className="select-none">{label}</span>}
        </motion.button>
    );
};

export default BackButton;
