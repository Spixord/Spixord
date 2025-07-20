import React from 'react';
import '../assets/css/dialogbox.css';

interface DialogBoxProps {
    classname?: string;
    content: React.ReactNode;
}

export const DialogBox: React.FC<DialogBoxProps> = ({ classname, content }) => {
    return (
        <div
            className={`absolute bg-white rounded-md p-2 speech-bubble ${classname}`}
        >
            <div className="relative">{content}</div>
        </div>
    );
};
