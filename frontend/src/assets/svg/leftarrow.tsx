import React from 'react';

interface LeftArrowProps {
    width: string | number;
    height?: string | number;
    classname?: string;
}

const LeftArrow: React.FC<LeftArrowProps> = ({ width, height, classname }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            className={classname}
        >
            <path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" />
        </svg>
    );
};

export default LeftArrow;
