import React from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@stores/authStore';
import { Button } from '@components/Button';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import { SubHeading } from '@components/SubHeading';
import { hasRole } from '@utils/authUtils';

export const ArtistRoleGuard: React.FC = () => {
    const navigate = useNavigate();
    const user = useAuthStore((state) => state.user);

    if (hasRole(user, 'ARTIST')) return <Outlet />;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background p-4">
            <div className="w-full max-w-md space-y-6 rounded-lg bg-surface-raised p-8 shadow-xl">
                <div className="space-y-2 text-center">
                    <Heading
                        text="Artist Access Required"
                        level={2}
                        variant="section"
                    />
                    <SubHeading
                        className="text-center"
                        variant="muted"
                        text="You need to be an approved artist to access the Studio
                        and publish 3D models on Spixord."
                    />
                </div>

                <div className="space-y-3">
                    <Button
                        text="Apply for Artist Role"
                        onClick={() => navigate('/apply/artist')}
                        fullWidth={true}
                    />
                    <Button
                        text="Go to Home"
                        onClick={() => navigate('/')}
                        fullWidth={true}
                        className="bg-neutral-200 text-neutral-800 transition-colors hover:bg-neutral-300 dark:bg-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-600"
                    />
                </div>

                <div className="border-t border-border pt-4">
                    <Text size="sm" align="center">
                        Already applied? Check your application status in your
                        account settings.
                    </Text>
                </div>
            </div>
        </div>
    );
};
