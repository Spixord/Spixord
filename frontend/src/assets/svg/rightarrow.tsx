import React from 'react';

interface RightArrowProps {
    width: string | number;
    height?: string | number;
    classname?: string;
    fillColor?: string;
}

const RightArrow: React.FC<RightArrowProps> = ({
    width,
    height,
    classname,
    fillColor,
}) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            fill={fillColor}
            className={classname}
        >
            <path d="M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z" />
        </svg>
    );
};

export default RightArrow;
