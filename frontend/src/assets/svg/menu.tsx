import React from 'react';

interface MenuProps {
    width: number | string;
    height?: number | string;
    className?: string;
}

const Menu: React.FC<MenuProps> = ({ width, height, className }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            className={className}
        >
            <path d="M120-240v-80h720v80H120Zm0-200v-80h720v80H120Zm0-200v-80h720v80H120Z" />
        </svg>
    );
};

export default Menu;
