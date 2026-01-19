import React from 'react';

interface LogoProps {
    height?: string;
    width: string;
    classname?: string;
}

const LogoIcon: React.FC<LogoProps> = ({ classname, height, width }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 1024 1024"
            className={classname}
            width={width}
            height={height}
        >
            <defs>
                <linearGradient
                    id="a"
                    x1={510.2}
                    x2={694.86}
                    y1={346.12}
                    y2={346.12}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#9d4edd" />
                    <stop offset={1} stopColor="#5a189a" />
                </linearGradient>
                <linearGradient
                    id="b"
                    x1={333.32}
                    x2={511.26}
                    y1={346.12}
                    y2={346.12}
                    data-name="New Gradient Swatch 1"
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#9d4edd" />
                    <stop offset={1} stopColor="#5a189a" />
                </linearGradient>
                <linearGradient
                    id="c"
                    x1={430.27}
                    x2={352.88}
                    y1={385.49}
                    y2={519.53}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#9d4edd" />
                    <stop offset={1} stopColor="#5a189a" />
                </linearGradient>
                <linearGradient
                    id="d"
                    x1={387.57}
                    x2={636.37}
                    y1={440.19}
                    y2={583.84}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#7b2cbf" />
                    <stop offset={1} stopColor="#ff9100" />
                </linearGradient>
                <linearGradient
                    id="e"
                    x1={512}
                    x2={677.88}
                    y1={594.94}
                    y2={594.94}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#ff9e00" />
                    <stop offset={1} stopColor="#ff8500" />
                </linearGradient>
                <linearGradient
                    id="f"
                    x1={512}
                    x2={677.88}
                    y1={677.88}
                    y2={677.88}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#ff8500" />
                    <stop offset={1} stopColor="#ff9e00" />
                </linearGradient>
                <linearGradient
                    id="g"
                    x1={503.67}
                    x2={426.28}
                    y1={590.13}
                    y2={724.17}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset={0} stopColor="#ff9e00" />
                    <stop offset={1} stopColor="#ff8500" />
                </linearGradient>
            </defs>
            <g data-name="Normal">
                <path
                    d="M677.89 346.12 512 263.17v165.89l165.89-82.94z"
                    style={{
                        fill: "url(#a)",
                    }}
                />
                <path
                    d="M346.12 346.12 512 429.06V263.17l-165.88 82.95z"
                    style={{
                        fill: "url(#b)",
                    }}
                />
                <path
                    d="m512 429.06-165.88-82.94-.01 165.88L512 429.06z"
                    style={{
                        fill: "url(#c)",
                    }}
                />
                <path
                    d="M677.83 512.03 512 429.06 346.12 512 512 594.94l165.83-82.91z"
                    style={{
                        fill: "url(#d)",
                    }}
                />
                <path
                    d="m512 594.94 165.88 82.94V512L512 594.94z"
                    style={{
                        fill: "url(#e)",
                    }}
                />
                <path
                    d="M677.88 677.89 512 594.94v165.89l165.88-82.94z"
                    style={{
                        fill: "url(#f)",
                    }}
                />
                <path
                    d="M346.12 677.88 512 760.83V594.94l-165.88 82.94z"
                    style={{
                        fill: "url(#g)",
                    }}
                />
            </g>
        </svg>
    );
};

export default LogoIcon;
