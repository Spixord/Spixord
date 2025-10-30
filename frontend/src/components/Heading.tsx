import React from 'react';
import { motion, MotionProps } from 'motion/react';

interface HeadingProps extends MotionProps {
    text: string;
    classname?: string;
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
