import React, { ReactNode } from 'react';
import { motion } from 'framer-motion';
import Cross from '../assets/svg/cross';
import { Heading } from './Heading';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'twoxl';
    backgroundClass?: string;
}

const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    size = 'md',
    backgroundClass = 'bg-white',
}) => {
    if (!isOpen) return null;

    // Size classes
    const sizeClasses = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        twoxl: 'max-w-2xl',
    };

    // Animation variants for modal
    const modalVariants = {
        hidden: { opacity: 0, scale: 0.9 },
        visible: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.9 },
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            {/* Animated Modal Container */}
            <motion.div
                className={`${sizeClasses[size]} bg-neutral-100 dark:bg-neutral-900 rounded-3xl shadow-lg p-2 relative`}
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={modalVariants}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
                <div
                    className={`rounded-2xl p-6 border border-neutral-200 dark:border-neutral-800 ${backgroundClass}`}
                >
                    <Cross
                        width={'24px'}
                        classname={
                            'absolute top-8 right-8 cursor-pointer fill-neutral-400 hover:fill-neutral-500 transition duration-200'
                        }
                        onClick={onClose}
                    />

                    {/* Title */}
                    {title && (
                        <Heading
                            classname={'text-lg dark:text-neutral-100'}
                            text={title}
                        />
                    )}

                    {/* Content */}
                    <div>{children}</div>
                </div>
            </motion.div>
        </div>
    );
};

export default Modal;
