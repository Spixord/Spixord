import React from 'react';

interface MenuProps {
    width: number | string;
    height?: number | string;
    classname?: string;
}

const Menu: React.FC<MenuProps> = ({ width, height, classname }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            className={classname}
        >
            <path d="M120-240v-80h720v80H120Zm0-200v-80h720v80H120Zm0-200v-80h720v80H120Z" />
        </svg>
    );
};

export default Menu;
