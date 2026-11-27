import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@stores/authStore';
import { Button } from '@components/Button';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';

interface ArtistRoleGuardProps {
    children: React.ReactNode;
}

const hasArtistRole = (roles: any[] | null | undefined): boolean => {
    if (!roles || !Array.isArray(roles)) return false;
    return roles.some(
        (role: any) => role?.name?.toString().toLowerCase() === 'artist'
    );
};

export const ArtistRoleGuard: React.FC<ArtistRoleGuardProps> = ({
    children,
}) => {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuthStore();
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate('/login');
            return;
        }

        const isArtist = hasArtistRole(user?.roles);
        if (!isArtist) {
            setShowModal(true);
        }
    }, [isAuthenticated, user, navigate]);

    const handleApply = () => {
        navigate('/apply/artist');
    };

    const handleGoHome = () => {
        navigate('/');
    };

    if (!isAuthenticated) {
        return null;
    }

    const isArtist = hasArtistRole(user?.roles);

    if (!isArtist && showModal) {
        return (
            <>
                {/* Backdrop */}
                <div className="bg-opacity-50 fixed inset-0 z-40 bg-black" />

                {/* Modal */}
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="w-full max-w-md space-y-6 rounded-lg bg-white p-8 shadow-xl dark:bg-neutral-800">
                        <div className="space-y-2 text-center">
                            <Heading
                                text="Artist Access Required"
                                level={2}
                                variant="section"
                            />
                            <Text classname="text-neutral-600 dark:text-neutral-300">
                                You need to be an approved artist to access the
                                Studio and publish 3D models on Spixord.
                            </Text>
                        </div>

                        <div className="space-y-3">
                            <Button
                                text="Apply for Artist Role"
                                onClick={handleApply}
                                classname="w-full rounded-lg bg-blue-500 py-3 font-medium text-white transition-colors hover:bg-blue-600"
                            />
                            <Button
                                text="Go to Home"
                                onClick={handleGoHome}
                                classname="w-full rounded-lg bg-neutral-200 py-3 font-medium text-neutral-800 transition-colors hover:bg-neutral-300 dark:bg-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-600"
                            />
                        </div>

                        <div className="border-t border-neutral-200 pt-4 dark:border-neutral-700">
                            <Text classname="text-center text-sm text-neutral-500 dark:text-neutral-400">
                                Already applied? Check your application status
                                in your account settings.
                            </Text>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return <>{children}</>;
};
