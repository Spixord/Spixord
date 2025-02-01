import React from 'react';

interface CheckProps {
    classname?: string;
    height?: string;
    width: string;
}

const Check: React.FC<CheckProps> = ({ classname, height = '24px', width }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            height={height}
            viewBox="0 -960 960 960"
            width={width}
            className={classname}
        >
            <path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z" />
        </svg>
    );
};

export default Check;
