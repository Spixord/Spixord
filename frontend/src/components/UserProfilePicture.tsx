import React, { FC, useState } from 'react';
import { generateGradient } from '../features/userProfile/profileGradient';

interface UserProfilePictureProps extends React.HTMLAttributes<HTMLDivElement> {
    url?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    onClick: () => void;
    classname?: string;
}

export const UserProfilePicture: FC<UserProfilePictureProps> = ({
    url,
    first_name,
    last_name,
    email,
    onClick,
    classname,
    ...props
}) => {
    const [loading, setLoading] = useState<boolean>(false);

    const profileGradient = generateGradient(email || '');

    const firstInitial = first_name?.[0] || '?';
    const lastInitial = last_name?.[0] || '?';

    return (
        <div>
            {loading ? (
                <div
                    className={`rounded-full bg-black ${classname || ''}`}
                ></div>
            ) : (
                <button
                    className={`flex items-center justify-center rounded-full w-10 h-10 text-white focus:outline-none ${classname || ''}`}
                    style={{ background: profileGradient }}
                    onClick={onClick}
                >
                    {firstInitial}
                    {lastInitial}
                </button>
            )}
        </div>
    );
};
