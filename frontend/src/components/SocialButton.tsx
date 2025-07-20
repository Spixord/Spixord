/// <reference types="vite-plugin-svgr/client" />
import React from 'react';
import GoogleIcon from '../assets/svg/google';
import TwitterIcon from '../assets/svg/twitter';
import AppleIcon from '../assets/svg/apple';

export const socialButtons = [
    {
        icon: <GoogleIcon classname="bg-none h-[32px]" />,
        text: 'Continue with Google',
        className:
            'border-black border-2 rounded-xl w-[24vw] max-md:w-[60vw] max-md:text-sm p-1 dark:border-none dark:bg-neutral-800 dark:text-neutral-100',
    },
    {
        icon: <AppleIcon classname="bg-none h-[32px]" />,
        text: 'Continue with Apple',
        className:
            'border-black border-2 rounded-xl w-[24vw] max-md:w-[60vw] max-md:text-sm p-1 dark:border-none dark:bg-neutral-800 dark:text-neutral-100',
    },
    {
        icon: <TwitterIcon classname="bg-none h-[32px]" />,
        text: 'Continue with Twitter',
        className:
            'border-black border-2 rounded-xl w-[24vw] max-md:w-[60vw] max-md:text-sm p-1 dark:border-none dark:bg-neutral-800 dark:text-neutral-100',
    },
];
