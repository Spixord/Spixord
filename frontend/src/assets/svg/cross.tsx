import React from 'react';

interface CrossProps {
    classname?: string;
    height?: string;
    width: string;
    fillColor: string;
    onClick?: () => void;
}

const Cross: React.FC<CrossProps> = ({
    classname,
    height = '24px',
    width,
    onClick,
}) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            className={classname}
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            onClick={onClick}
        >
            <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z" />
        </svg>
    );
};

export default Cross;
