import React from 'react';
import { motion } from 'framer-motion';

interface BackButtonProps {
    onClick?: () => void;
    fallbackUrl?: string;
    label?: string;
    classname?: string;
    baseclass?: string;
    disabled?: boolean;
    showLabel?: boolean;
}

const BackButton: React.FC<BackButtonProps> = ({
    onClick,
    fallbackUrl = '/',
    label = 'Back',
    classname = '',
    baseclass = '',
    disabled = false,
    showLabel = false,
}) => {
    // Arrow left icon SVG
    const ArrowLeftIcon = () => (
        <svg
            className={`h-12 w-12 ${classname}`}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 -960 960 960"
            role="button"
            aria-label="Go back"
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
            // Fallback navigation - you can customize this based on your routing library
            // For React Router: navigate(fallbackUrl)
            // For Next.js: router.push(fallbackUrl)
            window.location.href = fallbackUrl;
        }
    };

    return (
        <motion.button
            type="button"
            onClick={handleBack}
            disabled={disabled}
            className={`flex items-center ${baseclass} ${disabled ? 'cursor-no-drop' : 'cursor-pointer'}`}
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
