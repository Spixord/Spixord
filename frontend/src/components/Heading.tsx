import React from 'react';
import { motion, Target, Transition, VariantLabels } from 'motion/react';

interface HeadingProps {
    text: string;
    initial?: boolean | Target | VariantLabels;
    animate?: boolean | Target | VariantLabels;
    transition?: Transition;
    classname?: string;
    [key: string]: unknown;
}

export const Heading: React.FC<HeadingProps> = ({
    text,
    initial,
    animate,
    transition,
    classname = 'dark:text-neutral-100',
    ...restProps
}) => {
    return (
        <motion.div
            initial={initial}
            animate={animate}
            transition={transition}
            {...restProps}
        >
            <h1 className={`font-bold ${classname || ''}`}>{text}</h1>
        </motion.div>
    );
};
