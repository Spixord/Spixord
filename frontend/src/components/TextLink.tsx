import React, { CSSProperties, FC, ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface TextLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
    children: ReactNode;
    href: string;
    color?: string;
    underline?: boolean;
    classname?: string;
    style?: CSSProperties;
    openInNewTab?: boolean;
}

export const TextLink: FC<TextLinkProps> = ({
    children,
    href,
    underline = false,
    classname = 'text-sm text-blue-600 dark:text-blue-500',
    style,
    openInNewTab = false,
    ...props
}) => {
    return (
        <Link
            to={href}
            className={classname}
            style={{
                textDecoration: underline ? 'underline' : 'none',
                ...style,
            }}
            target={openInNewTab ? '_blank' : '_self'}
            rel={openInNewTab ? 'noopener noreferrer' : undefined} // Prevent security vulnerabilities for external links
            {...props}
        >
            {children}
        </Link>
    );
};
