import React from 'react';
import { motion, MotionProps } from 'framer-motion';

interface SubHeadingProps extends MotionProps {
    text: React.ReactNode;
    classname?: string;
}

export const SubHeading: React.FC<SubHeadingProps> = ({
    text,
    classname,
    ...motionProps
}) => {
    return (
        <motion.div {...motionProps}>
            <p
                className={
                    'max-md:text-sm mb-[32px] max-md:mb-[32px] ' + classname
                }
            >
                {text}
            </p>
        </motion.div>
    );
};
