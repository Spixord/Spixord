import React from 'react';

interface LogoProps {
    height?: string;
    width: string;
    classname?: string;
}

const LogoWordmark: React.FC<LogoProps> = ({ classname, height, width }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            xmlnsXlink="http://www.w3.org/1999/xlink"
            viewBox="0 0 1686.96 708.81"
            className={classname}
            width={width}
            height={height}
        >
            <defs>
                <linearGradient
                    id="linear-gradient"
                    x1={292.04}
                    x2={440.47}
                    y1={221.07}
                    y2={221.07}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#9d4edd" />
                    <stop offset={1} stopColor="#5a189a" />
                </linearGradient>
                <linearGradient
                    id="New_Gradient_Swatch_1"
                    x1={149.88}
                    x2={292.9}
                    y1={221.07}
                    y2={221.07}
                    data-name="New Gradient Swatch 1"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#9d4edd" />
                    <stop offset={1} stopColor="#5a189a" />
                </linearGradient>
                <linearGradient
                    id="linear-gradient-2"
                    x1={227.8}
                    x2={165.6}
                    y1={252.72}
                    y2={360.46}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#9d4edd" />
                    <stop offset={1} stopColor="#5a189a" />
                </linearGradient>
                <linearGradient
                    id="linear-gradient-3"
                    x1={193.48}
                    x2={393.46}
                    y1={296.69}
                    y2={412.15}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#7b2cbf" />
                    <stop offset={1} stopColor="#ff9100" />
                </linearGradient>
                <linearGradient
                    id="linear-gradient-4"
                    x1={293.49}
                    x2={426.82}
                    y1={421.07}
                    y2={421.07}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#ff9e00" />
                    <stop offset={1} stopColor="#ff8500" />
                </linearGradient>
                <linearGradient
                    id="linear-gradient-5"
                    x1={293.49}
                    x2={426.82}
                    y1={487.74}
                    y2={487.74}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#ff8500" />
                    <stop offset={1} stopColor="#ff9e00" />
                </linearGradient>
                <linearGradient
                    id="linear-gradient-6"
                    x1={286.79}
                    x2={224.59}
                    y1={417.21}
                    y2={524.94}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#ff9e00" />
                    <stop offset={1} stopColor="#ff8500" />
                </linearGradient>
                <filter
                    id="luminosity-invert"
                    width={102.96}
                    height={152.16}
                    x={1255.95}
                    y={264.32}
                    colorInterpolationFilters="sRGB"
                    filterUnits="userSpaceOnUse"
                >
                    <feColorMatrix
                        result="cm"
                        values="-1 0 0 0 1 0 -1 0 0 1 0 0 -1 0 1 0 0 0 1 0"
                    />
                </filter>
                <style>{".cls-3{fill:#9d4edd}"}</style>
                <mask
                    id="mask"
                    width={102.96}
                    height={152.16}
                    x={1255.95}
                    y={264.32}
                    maskUnits="userSpaceOnUse"
                >
                    <image
                        xlinkHref="data:image/png;base64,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"
                        width={429}
                        height={634}
                        style={{
                            filter: "url(#luminosity-invert)",
                        }}
                        transform="matrix(.24 0 0 .24 1255.95 264.32)"
                    />
                </mask>
            </defs>
            <g
                style={{
                    isolation: "isolate",
                }}
            >
                <g id="Horizontal_Black_BG">
                    <g id="Normal-8" data-name="Normal">
                        <g id="Icon">
                            <path
                                d="m426.83 221.07-133.34-66.66v133.33l133.34-66.67z"
                                style={{
                                    fill: "url(#linear-gradient)",
                                }}
                            />
                            <path
                                d="m160.16 221.08 133.33 66.66V154.41l-133.33 66.67z"
                                style={{
                                    fill: "url(#New_Gradient_Swatch_1)",
                                }}
                            />
                            <path
                                d="m293.49 287.74-133.33-66.67v133.34l133.33-66.67z"
                                style={{
                                    fill: "url(#linear-gradient-2)",
                                }}
                            />
                            <path
                                d="m426.78 354.43-133.29-66.69-133.33 66.67 133.33 66.66 133.29-66.64z"
                                style={{
                                    fill: "url(#linear-gradient-3)",
                                }}
                            />
                            <path
                                d="m293.49 421.08 133.33 66.66V354.41l-133.33 66.67z"
                                style={{
                                    fill: "url(#linear-gradient-4)",
                                }}
                            />
                            <path
                                d="m426.82 487.74-133.33-66.67v133.34l133.33-66.67z"
                                style={{
                                    fill: "url(#linear-gradient-5)",
                                }}
                            />
                            <path
                                d="m160.16 487.74 133.33 66.67V421.07l-133.33 66.67z"
                                style={{
                                    fill: "url(#linear-gradient-6)",
                                }}
                            />
                        </g>
                        <g id="Wordmark">
                            <path
                                d="M567.5 370.07c4.24 12.77 14.46 21.17 39.02 21.17 23 0 29.65-7.02 29.65-16.57 0-10.2-6.81-15.95-38-21.24-51.35-8.78-60.69-25.46-60.69-45.31 0-29.55 28.45-44.65 63.43-44.65 50.79 0 64.57 26.11 66.25 43.31H631.2c-2.09-7.33-7.02-17.14-31.42-17.14-17.11 0-25.78 5.44-25.78 15.01 0 8.55 6.09 12.85 33.87 17.84 56.22 10.09 65.02 27.06 65.02 48.53 0 25.65-20.13 46.37-69.76 46.37-46.29 0-67.14-20.66-71.63-47.31h35.99ZM702 266.43h76.56c34.4 0 57.28 17.4 57.28 46.51s-21.55 48.38-57.85 48.38h-39.91v53.09h-36.09V266.43Zm36.1 67h37.12c15.21 0 24.83-5.22 24.83-19.91 0-11.98-7.37-19.39-24.83-19.39H738.1v39.31ZM896.74 266.43v147.98h-35.91V266.43h35.91ZM1030.38 414.41l-37.77-51.77h-.45l-36.64 51.77h-40.1l56.99-75.63-55.35-72.35h42.37l35.07 47.8.21-.02 35.31-47.78h38.67l-55.34 70.71 58.51 77.27h-41.49ZM1233.42 339.91c0 41.01-27.35 77.65-81.17 77.65-50.18 0-78.85-34.3-78.85-77.49 0-40.7 30.36-76.79 80.51-76.79s79.51 36.27 79.51 76.63Zm-122.16-.29c0 27.98 14.18 49.9 43.02 49.9s41.28-25.13 41.28-49.19c0-26.22-12.78-49.01-42.73-49.01s-41.58 23.36-41.58 48.3ZM1382.8 266.43h66.89c49.86 0 77.14 32.36 77.14 71.4 0 47.37-34.83 76.58-77.91 76.58h-66.12V266.43Zm35.91 120.15h25.48c28.95 0 44.59-16.31 44.59-47.77 0-27.38-14.32-44.36-44.13-44.73h-25.95v92.5Z"
                                className="cls-3"
                            />
                            <g id="R">
                                <path
                                    d="M1353.06 385.88v-7.39c0-26.58-15.88-32.4-21.94-34.78 14.65-4.65 25.75-15.9 25.75-35 0-25.44-19.53-42.27-53.65-42.27h-45.04v26.93h37.32c16.94 0 24.68 6.63 24.68 18.33 0 12.48-7.55 18.76-24.99 18.76h-37.01v26.93h30.07c21.57 0 27.06 6.24 27.06 21.2v4.86c0 15.71.29 24.46 2.77 30.97h36.86c-2.05-6.99-1.87-18.38-1.87-28.53Z"
                                    className="cls-3"
                                />
                                <g
                                    style={{
                                        mask: "url(#mask)",
                                    }}
                                >
                                    <g
                                        style={{
                                            mixBlendMode: "multiply",
                                            opacity: 0.75,
                                        }}
                                    >
                                        <path
                                            d="M1353.06 385.88v-7.39c0-26.58-15.88-32.4-21.94-34.78 14.65-4.65 25.75-15.9 25.75-35 0-25.44-19.53-42.27-53.65-42.27h-45.04v26.93h37.32c16.94 0 24.68 6.63 24.68 18.33 0 12.48-7.55 18.76-24.99 18.76h-37.01v26.93h30.07c21.57 0 27.06 6.24 27.06 21.2v4.86c0 15.71.29 24.46 2.77 30.97h36.86c-2.05-6.99-1.87-18.38-1.87-28.53Z"
                                            style={{
                                                fill: "#afafaf",
                                            }}
                                        />
                                    </g>
                                </g>
                            </g>
                        </g>
                    </g>
                </g>
            </g>
        </svg>
    );
};

export default LogoWordmark;
