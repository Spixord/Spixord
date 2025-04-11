import React from 'react';
import { useAuthStore } from '@stores/authStore';
import { Navigate } from 'react-router-dom';
import { hasRole } from '@utils/authUtils';

interface AdminRouteProps {
    children: React.ReactNode;
}

export const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
    const { isAuthenticated, user } = useAuthStore();

    if (isAuthenticated === undefined || user === undefined) {
        return <div>Loading...</div>;
    }

    if (!isAuthenticated || !hasRole(user, 'ADMIN')) {
        console.log('Redirecting to /login');
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
};
