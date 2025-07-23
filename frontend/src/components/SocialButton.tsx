/// <reference types="vite-plugin-svgr/client" />
import React from 'react';
import GoogleIcon from '../assets/svg/google';
import FacebookIcon from '../assets/svg/facebook';
import AppleIcon from '../assets/svg/apple';

export const socialButtons = [
    {
        icon: <GoogleIcon classname="mr-2 h-[32px] bg-none" />,
        text: 'Continue with Google',
        className:
            'border-black border-2 rounded-xl w-[24vw] max-md:w-[60vw] max-md:text-sm p-1 dark:border-none dark:bg-neutral-800 dark:text-neutral-100',
    },
    {
        icon: <AppleIcon classname="mr-2 h-[32px] bg-none" />,
        text: 'Continue with Apple',
        className:
            'border-black border-2 rounded-xl w-[24vw] max-md:w-[60vw] max-md:text-sm p-1 dark:border-none dark:bg-neutral-800 dark:text-neutral-100',
    },
    {
        icon: <FacebookIcon classname="mr-2 h-[32px] bg-none" />,
        text: 'Continue with Facebook',
        className:
            'border-black border-2 rounded-xl w-[24vw] max-md:w-[60vw] max-md:text-sm p-1 dark:border-none dark:bg-neutral-800 dark:text-neutral-100',
    },
];
