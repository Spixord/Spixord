import React from 'react';
import { type HTMLMotionProps, motion } from 'motion/react';

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

type HeadingVariant = 'display' | 'page' | 'section' | 'subsection' | 'card';

type HeadingTone = 'default' | 'muted' | 'brand';

interface HeadingProps extends Omit<
    HTMLMotionProps<'h2'>,
    'children' | 'className'
> {
    text: string;
    level?: HeadingLevel;
    variant?: HeadingVariant;
    tone?: HeadingTone;
    className?: string;
}

const variantStyles: Record<HeadingVariant, string> = {
    display:
        'font-display text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl',
    page: 'font-display text-3xl font-bold tracking-tight sm:text-4xl',
    section: 'font-display text-xl font-semibold tracking-tight sm:text-2xl',
    subsection: 'font-sans text-lg font-semibold tracking-tight',
    card: 'font-sans text-base font-semibold',
};

const toneStyles: Record<HeadingTone, string> = {
    default: 'text-foreground',
    muted: 'text-muted-foreground',
    brand: 'text-primary',
};

export const Heading: React.FC<HeadingProps> = ({
    text,
    level = 2,
    variant = 'section',
    tone = 'default',
    className = '',
    ...restProps
}) => {
    const headingProps: HTMLMotionProps<'h2'> = {
        ...restProps,
        className: [
            'leading-tight',
            variantStyles[variant],
            toneStyles[tone],
            className,
        ]
            .filter(Boolean)
            .join(' '),
    };

    switch (level) {
        case 1:
            return <motion.h1 {...headingProps}>{text}</motion.h1>;
        case 2:
            return <motion.h2 {...headingProps}>{text}</motion.h2>;
        case 3:
            return <motion.h3 {...headingProps}>{text}</motion.h3>;
        case 4:
            return <motion.h4 {...headingProps}>{text}</motion.h4>;
        case 5:
            return <motion.h5 {...headingProps}>{text}</motion.h5>;
        case 6:
            return <motion.h6 {...headingProps}>{text}</motion.h6>;
    }
};
