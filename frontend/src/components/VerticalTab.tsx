import React, { FC } from 'react';

interface VerticalTabProps extends React.HTMLAttributes<HTMLDivElement> {
    text: string;
    icon: React.ReactNode;
    isActive: boolean;
    onClick: () => void;
    classname?: string;
}

export const VerticalTab: FC<VerticalTabProps> = ({
    text,
    icon,
    isActive,
    onClick,
    classname = '',
    ...restProps
}) => {
    return (
        <div
            className={
                `flex items-center rounded-md gap-2 px-2 py-2 mx-4 hover:cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-700 ${
                    isActive
                        ? 'hover:bg-neutral-200 dark:hover:bg-neutral-800 bg-neutral-200 dark:bg-neutral-800'
                        : ''
                } transition-all ease-in-out duration-300 ` + classname
            }
            onClick={onClick}
            {...restProps}
        >
            {icon}
            <div
                className={`font-bold ${
                    isActive
                        ? 'text-neutral-800 dark:text-neutral-100'
                        : 'text-neutral-500 dark:text-neutral-300'
                }`}
            >
                {text}
            </div>
        </div>
    );
};
