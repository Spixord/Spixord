import React from 'react';
import { motion } from 'framer-motion';

interface HeadingProps {
    text: string;
    initial?: object;
    animate?: object;
    transition?: object;
    classname?: string;
    [key: string]: any;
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
