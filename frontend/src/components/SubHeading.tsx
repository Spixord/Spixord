import React from 'react';
import { motion, type MotionProps } from 'framer-motion';

type SubHeadingSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
type SubHeadingVariant = 'default' | 'muted';

interface SubHeadingProps extends Omit<MotionProps, 'className'> {
    text: React.ReactNode;
    size?: SubHeadingSize;
    variant?: SubHeadingVariant;
    className?: string;
    containerClassName?: string;
}

const sizeClasses: Record<SubHeadingSize, string> = {
    sm: 'text-sm leading-5',
    md: 'text-base leading-6',
    lg: 'text-lg leading-7',
    xl: 'text-xl leading-7',
    '2xl': 'text-2xl leading-8',
};

const variantClasses: Record<SubHeadingVariant, string> = {
    default: 'text-foreground',
    muted: 'text-muted-foreground',
};

export const SubHeading: React.FC<SubHeadingProps> = ({
    text,
    size = 'md',
    variant = 'default',
    className = '',
    containerClassName = '',
    ...motionProps
}) => {
    return (
        <motion.div {...motionProps} className={containerClassName}>
            <p
                className={`font-sans font-medium ${sizeClasses[size]} ${variantClasses[variant]} ${className} `}
            >
                {text}
            </p>
        </motion.div>
    );
};
