import React, { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import SignupScreen from './pages/Signup/SignupScreen';
import ProtectedRoute from './components/ProtectedRoute';
import LoginScreen from './pages/Login/LoginScreen';
import { AdminRoute } from '@components/AdminRoute';
import AdminDashboard from '@pages/AdminDashboard';
import AssetDetailScreen from '@pages/Marketplace/AssetDetailScreen';
import { LandingScreen } from '@pages/LandingScreen';
import { ArtistRoleGuard } from '@components/ArtistRoleGuard';
import { StudioLayout } from '@pages/Studio/StudioLayout';
import Dashboard from '@pages/Studio/components/Dashboard';
import Publish from '@pages/Studio/components/Publish';
import Analytics from '@pages/Studio/components/Analytics';

const Market = lazy(() => import('@pages/Marketplace/StoreLandingScreen'));
const UserAccount = lazy(() => import('./pages/UserAccount/UserAccount'));
const ProfileApplication = lazy(
    () => import('./pages/ProfileApplication/ProfileApplicationScreen')
);
const ArtistProfileApplication = lazy(
    () =>
        import('./pages/ArtistProfileApplication/ArtistProfileApplicationScreen')
);

const AppRoutes: React.FC = () => {
    return (
        // <Suspense fallback={<div>Loading...</div>}>
        //     <Router>
        <Routes>
            {/* Public Routes */}
            <Route path={'/'} element={<LandingScreen />} />
            <Route path={'login'} element={<LoginScreen />} />
            <Route path={'signup'} element={<SignupScreen />} />
            <Route path={'store'} element={<Market />} />
            <Route path="store/asset/:id" element={<AssetDetailScreen />} />

            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
                <Route element={<ArtistRoleGuard />}>
                    <Route element={<StudioLayout />}>
                        <Route path={'studio'} element={<Dashboard />} />
                        <Route path={'publish'} element={<Publish />} />
                    </Route>
                    <Route
                        path="studio/asset/:id"
                        element={<AssetDetailScreen />}
                    />
                    <Route path={'analytics'} element={<Analytics />} />
                    <Route path="analytics/:assetId" element={<Analytics />} />
                </Route>

                <Route path={'account'} element={<UserAccount />} />
                <Route path={'apply'} element={<ProfileApplication />} />
                <Route
                    path={'apply/artist'}
                    element={<ArtistProfileApplication />}
                />
            </Route>

            <Route
                path="/admin/*"
                element={
                    <AdminRoute>
                        <AdminDashboard />
                    </AdminRoute>
                }
            />

            {/* Catch-All Route */}
            <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        //     </Router>
        // </Suspense>
    );
};

export default AppRoutes;
