import React, { lazy, Suspense } from 'react';
import {
    BrowserRouter as Router,
    Navigate,
    Route,
    Routes,
} from 'react-router-dom';
import SignupScreen from './pages/Signup/SignupScreen';
import ProtectedRoute from './components/ProtectedRoute';
import LoginScreen from './pages/Login/LoginScreen';
import { LandingScreen } from '@pages/LandingScreen';
import { AdminRoute } from '@components/AdminRoute';
import AdminDashboard from '@pages/AdminDashboard';
import StudioScreen from '@pages/Studio/StudioScreen';
import Publish from '@pages/Studio/Publish';
import AssetDetailScreen from '@pages/Studio/AssetDetailScreen';
import Analytics from '@pages/Studio/Analytics';
// import { ArtistRoleGuard } from '@components/ArtistRoleGuard';
import { WaitList } from '@pages/WaitList';
import { StudioLayout } from '@components/StudioLayout';

// Lazy-loaded components for rarely accessed or large pages
const Market = lazy(() => import('./pages/Marketplace/MarketLanding'));
const UserAccount = lazy(() => import('./pages/UserAccount/UserAccount'));
const ProfileApplication = lazy(
    () => import('./pages/ProfileApplication/ProfileApplicationScreen')
);
const ArtistProfileApplication = lazy(
    () =>
        import(
            './pages/ArtistProfileApplication/ArtistProfileApplicationScreen'
        )
);

const AppRoutes: React.FC = () => {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <Router>
                <Routes>
                    {/* Public Routes */}
                    {/*<Route path={'/'} element={<LandingScreen />} />*/}
                    <Route path={'/'} element={<WaitList />} />
                    <Route path={'login'} element={<LoginScreen />} />
                    <Route path={'signup'} element={<SignupScreen />} />
                    <Route path={'store'} element={<Market />} />
                    {/*<Route path={'studio'} element={<ArtistRoleGuard>*/}
                    {/*            <StudioScreen />*/}
                    {/*        </ArtistRoleGuard>} />*/}
                    {/*<Route path={'publish'} element={<ArtistRoleGuard>*/}
                    {/*            <Publish />*/}
                    {/*        </ArtistRoleGuard>} />*/}
                    <Route element={<StudioLayout />}>
                    <Route path={'studio'} element={<StudioScreen />} />
                    <Route path={'publish'} element={<Publish />} />
                    </Route>
                    {/*<Route path="asset/:id" element={<AssetDetailScreen />} />*/}
                    <Route
                        path="studio/asset/:id"
                        element={<AssetDetailScreen />}
                    />
                    <Route
                        path="store/asset/:id"
                        element={<AssetDetailScreen />}
                    />
                    <Route path={'analytics'} element={<Analytics />} />
                    <Route path="/analytics/:assetId" element={<Analytics />} />

                    {/* Protected Routes */}
                    <Route element={<ProtectedRoute />}>
                        <Route path={'account'} element={<UserAccount />} />
                        <Route
                            path={'apply'}
                            element={<ProfileApplication />}
                        />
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
                    <Route
                        path="*"
                        element={<Navigate to="/login" replace />}
                    />
                </Routes>
            </Router>
        </Suspense>
    );
};

export default AppRoutes;