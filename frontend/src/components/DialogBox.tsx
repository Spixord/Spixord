import React from 'react';
import '../assets/css/dialogbox.css';

interface DialogBoxProps {
    className?: string;
    content: React.ReactNode;
}

export const DialogBox: React.FC<DialogBoxProps> = ({
    className = '',
    content,
}) => {
    return (
        <div
            className={[
                'speech-bubble absolute z-50 rounded-md border border-border',
                'bg-popover p-2 text-popover-foreground shadow-lg',
                className,
            ]
                .filter(Boolean)
                .join(' ')}
        >
            <div className="relative z-10">{content}</div>
        </div>
    );
};
