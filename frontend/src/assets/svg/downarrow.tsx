import React from 'react';

interface DownarrowProps {
    height: number | string;
    width: number | string;
}

const DownArrow: React.FC<DownarrowProps> = ({ height, width }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            fill="#e3e3e3"
        >
            <path d="M480-344 240-584l56-56 184 184 184-184 56 56-240 240Z" />
        </svg>
    );
};
export default DownArrow;
