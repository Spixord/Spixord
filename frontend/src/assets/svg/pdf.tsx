import React from 'react';

interface PDFIconProps {
    height?: string;
    width: string;
    classname?: string;
}

const PDFIcon: React.FC<PDFIconProps> = ({ classname, height, width }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            id="Layer_1"
            data-name="Layer 1"
            viewBox="0 0 326.4 382.85"
            height={height}
            width={width}
            className={classname}
        >
            <path
                fill="#e6e7e8"
                d="M201.5 89.49V52.71c0-18.15-14.71-32.86-32.86-32.86H32.86C14.71 19.85 0 34.56 0 52.71v283.86c0 25.56 20.72 46.28 46.28 46.28h224.86c18.15 0 32.86-14.71 32.86-32.86V155.21c0-18.15-14.71-32.86-32.86-32.86h-36.78c-18.15 0-32.86-14.71-32.86-32.86"
            ></path>
            <path
                fill="#ed1c24"
                d="M213.76 75.7V38.92c0-18.15-14.71-32.86-32.86-32.86H45.12c-18.15 0-32.86 14.71-32.86 32.86V336.2c0 18.15 14.71 32.86 32.86 32.86H283.4c18.15 0 32.86-14.71 32.86-32.86V141.42c0-18.15-14.71-32.86-32.86-32.86h-36.78c-18.15 0-32.86-14.71-32.86-32.86"
            ></path>
            <path
                fill="#be1e2d"
                d="m254.47 96.51 56.8.37c13.62.09 20.3-16.56 10.39-25.91L250.82 4.12c-9.63-9.09-25.45-2.15-25.29 11.09l.65 55.05c.25 15.2 13.11 27.14 28.29 26.25"
            ></path>
            <text
                fill="#fff"
                fontFamily='OpenSans-ExtraBold,"Open Sans"'
                fontSize="90px"
                fontWeight="700"
                transform="translate(77.72 259.17)"
            >
                <tspan x="0" y="0">
                    PDF
                </tspan>
            </text>
        </svg>
    );
};

export default PDFIcon;
