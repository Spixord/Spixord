import React from 'react';
import GoogleIcon from '@assets/svg/google';
import FacebookIcon from '@assets/svg/facebook';
import AppleIcon from '@assets/svg/apple';

interface SocialButtonConfig {
    icon: React.ReactNode;
    text: string;
    className: string;
}

const socialButtonClassName = `
    flex w-full max-w-sm items-center justify-center
    rounded-control border border-border
    bg-surface-raised px-4 py-2
    font-sans text-sm font-medium text-foreground
    transition-colors duration-200
    hover:border-border-strong hover:bg-surface-muted
    focus-visible:outline-none
    focus-visible:ring-2 focus-visible:ring-ring
    disabled:cursor-not-allowed disabled:opacity-60
`;

export const socialButtons: SocialButtonConfig[] = [
    {
        icon: <GoogleIcon classname="mr-3 h-7 w-7 shrink-0 bg-none" />,
        text: 'Continue with Google',
        className: socialButtonClassName,
    },
    {
        icon: <AppleIcon classname="mr-3 h-7 w-7 shrink-0 bg-none" />,
        text: 'Continue with Apple',
        className: socialButtonClassName,
    },
    {
        icon: <FacebookIcon classname="mr-3 h-7 w-7 shrink-0 bg-none" />,
        text: 'Continue with Facebook',
        className: socialButtonClassName,
    },
];
