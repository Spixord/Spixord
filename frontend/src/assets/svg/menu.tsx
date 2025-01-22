import React from 'react';

interface MenuProps {
    width: number | string;
    height: number | string;
    fillColor: string;
}

const Menu: React.FC<MenuProps> = ({ width, height, fillColor }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            fill={fillColor}
        >
            <path d="M120-240v-80h720v80H120Zm0-200v-80h720v80H120Zm0-200v-80h720v80H120Z" />
        </svg>
    );
};

export default Menu;
