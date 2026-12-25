import React from 'react';

interface LeftArrowProps {
    width: string | number;
    height?: string | number;
    className?: string;
}

const LeftArrow: React.FC<LeftArrowProps> = ({
    width,
    height,
    className = '',
}) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox="0 -960 960 960"
            className={className}
            fill="currentColor"
            aria-hidden="true"
        >
            <path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" />
        </svg>
    );
};

export default LeftArrow;
