import React, { type FC, type ReactNode } from 'react';

type TextSize = 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';

type TextWeight = 'normal' | 'medium' | 'semibold' | 'bold' | 'extrabold';

type TextColor =
    | 'default'
    | 'muted'
    | 'primary'
    | 'secondary'
    | 'accent'
    | 'success'
    | 'warning'
    | 'danger';

type TextAlign = 'left' | 'center' | 'right' | 'justify';

interface TextProps extends React.HTMLAttributes<HTMLParagraphElement> {
    children: ReactNode;
    size?: TextSize;
    weight?: TextWeight;
    color?: TextColor;
    align?: TextAlign;
}

const sizeClasses: Record<TextSize, string> = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
    '4xl': 'text-4xl',
};

const weightClasses: Record<TextWeight, string> = {
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold',
    extrabold: 'font-extrabold',
};

const colorClasses: Record<TextColor, string> = {
    default: 'text-foreground',
    muted: 'text-muted-foreground',
    primary: 'text-primary',
    secondary: 'text-secondary',
    accent: 'text-accent',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
};

const alignClasses: Record<TextAlign, string> = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
    justify: 'text-justify',
};

export const Text: FC<TextProps> = ({
    children,
    size = 'base',
    weight,
    color = 'default',
    align,
    className = '',
    ...props
}) => {
    return (
        <p
            className={[
                'font-sans',
                sizeClasses[size],
                weight && weightClasses[weight],
                colorClasses[color],
                align && alignClasses[align],
                className,
            ]
                .filter(Boolean)
                .join(' ')}
            {...props}
        >
            {children}
        </p>
    );
};
