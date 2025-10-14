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
    return roles.some((role: any) =>
        role?.name?.toString().toLowerCase() === 'artist'
    );
};

export const ArtistRoleGuard: React.FC<ArtistRoleGuardProps> = ({ children }) => {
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
                <div className="fixed inset-0 bg-black bg-opacity-50 z-40" />

                {/* Modal */}
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-xl max-w-md w-full p-8 space-y-6">
                        <div className="text-center space-y-2">
                            <Heading text="Artist Access Required" classname="text-2xl" />
                            <Text classname="text-neutral-600 dark:text-neutral-300">
                                You need to be an approved artist to access the Studio and publish 3D models on Schwarz.
                            </Text>
                        </div>

                        <div className="space-y-3">
                            <Button
                                text="Apply for Artist Role"
                                onClick={handleApply}
                                classname="w-full bg-blue-500 text-white hover:bg-blue-600 py-3 rounded-lg font-medium transition-colors"
                            />
                            <Button
                                text="Go to Home"
                                onClick={handleGoHome}
                                classname="w-full bg-neutral-200 dark:bg-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-300 dark:hover:bg-neutral-600 py-3 rounded-lg font-medium transition-colors"
                            />
                        </div>

                        <div className="pt-4 border-t border-neutral-200 dark:border-neutral-700">
                            <Text classname="text-sm text-center text-neutral-500 dark:text-neutral-400">
                                Already applied? Check your application status in your account settings.
                            </Text>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return <>{children}</>;
};