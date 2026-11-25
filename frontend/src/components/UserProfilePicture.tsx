import React, { type ButtonHTMLAttributes, useEffect, useState } from 'react';
import { generateGradient } from '@features/userProfile/profileGradient';

interface UserProfilePictureProps extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'children'
> {
    url?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    className?: string;
}

export const UserProfilePicture: React.FC<UserProfilePictureProps> = ({
    url,
    first_name,
    last_name,
    email,
    onClick,
    className = '',
    style,
    type = 'button',
    'aria-label': ariaLabel,
    ...buttonProps
}) => {
    const [imageError, setImageError] = useState(false);

    useEffect(() => {
        setImageError(false);
    }, [url]);

    const profileGradient = generateGradient(email || '');

    const firstInitial = first_name?.[0]?.toUpperCase() || '?';
    const lastInitial = last_name?.[0]?.toUpperCase() || '';

    const showImage = Boolean(url && !imageError);

    return (
        <button
            type={type}
            onClick={onClick}
            aria-label={
                ariaLabel ||
                `Open profile menu for ${
                    [first_name, last_name].filter(Boolean).join(' ') || 'user'
                }`
            }
            className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-sans font-semibold text-white transition-opacity duration-200 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none ${className} `}
            style={{
                ...style,
                ...(showImage ? {} : { background: profileGradient }),
            }}
            {...buttonProps}
        >
            {showImage ? (
                <img
                    src={url}
                    alt=""
                    onError={() => setImageError(true)}
                    className="h-full w-full rounded-full object-cover"
                />
            ) : (
                <span aria-hidden="true">
                    {firstInitial}
                    {lastInitial}
                </span>
            )}
        </button>
    );
};
