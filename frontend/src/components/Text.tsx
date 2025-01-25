import React, { CSSProperties, FC, ReactNode } from 'react';

interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
    children: ReactNode;
    classname?: string;
    style?: CSSProperties;
    color?: string;
    fontSize?: string | number;
    fontWeight?: 'normal' | 'bold' | 'bolder' | 'lighter' | number;
    textAlign?: 'left' | 'center' | 'right' | 'justify';
}

export const Text: FC<TextProps> = ({
    children,
    classname = 'dark:text-neutral-100',
    style,
    ...props
}) => {
    return (
        <p
            className={classname}
            style={{
                ...style,
            }}
            {...props}
        >
            {children}
        </p>
    );
};
