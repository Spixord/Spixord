import React, { type CSSProperties, type FC, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface TextLinkProps extends Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    'href' | 'className'
> {
    children: ReactNode;
    href: string;
    underline?: boolean;
    className?: string;
    style?: CSSProperties;
    openInNewTab?: boolean;
}

export const TextLink: FC<TextLinkProps> = ({
    children,
    href,
    underline = false,
    className = 'text-sm text-primary hover:text-primary-hover',
    style,
    openInNewTab = false,
    target,
    rel,
    ...props
}) => {
    return (
        <Link
            to={href}
            className={`transition-colors duration-200 ${underline ? 'underline underline-offset-2' : 'no-underline'} ${className} `}
            style={style}
            target={openInNewTab ? '_blank' : target}
            rel={
                openInNewTab
                    ? [rel, 'noopener', 'noreferrer'].filter(Boolean).join(' ')
                    : rel
            }
            {...props}
        >
            {children}
        </Link>
    );
};
