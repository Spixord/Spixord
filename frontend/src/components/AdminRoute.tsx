import React from 'react';
import { useAuthStore } from '@stores/authStore';
import { Navigate } from 'react-router-dom';
import { hasRole } from '@utils/authUtils';

interface AdminRouteProps {
    children: React.ReactNode;
}

export const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
    const { isAuthenticated, authResolved, user } = useAuthStore();

    if (!authResolved) {
        return <div>Loading...</div>;
    }

    if (!isAuthenticated || !hasRole(user, 'ADMIN')) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
};
