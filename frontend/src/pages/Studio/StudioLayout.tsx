import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import LogoWordmark from '@assets/svg/logo-wordmark';
import { UserProfilePicture } from '@components/UserProfilePicture';
import { useAuthStore } from '@stores/authStore';
import { VerticalTab } from '@components/VerticalTab';
import Sidebar from '@components/Sidebar';
import SearchBar from '@components/SearchBar';
import { Button } from '@components/Button';
import { ExpandedOnly } from '@components/SidebarContext';

export const StudioLayout: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
    const user = useAuthStore((state) => state.user);

    const toggleSidebar = () => {
        setIsSidebarExpanded((prev) => !prev);
    };

    return (
        <div className="relative min-h-screen w-full overflow-clip bg-background text-foreground">
            {/* Subtle Spixord brand ambience */}
            <div className="pointer-events-none absolute -right-[100px] -bottom-[100px] h-[450px] w-[450px] rounded-full bg-[radial-gradient(circle,#FF8500_0%,#8D86C9_45%,#5A189A_75%,transparent_100%)] opacity-[0.12]" />
            <div className="pointer-events-none absolute -top-[50px] -left-[50px] h-[450px] w-[450px] rounded-full bg-[radial-gradient(circle,#DFD4E9_0%,#8D86C9_50%,#5A189A_85%,transparent_100%)] opacity-[0.15]" />

            <div className="relative z-10 flex min-h-screen w-full backdrop-blur-3xl">
                <Sidebar
                    variant="collapsible"
                    isExpanded={isSidebarExpanded}
                    onToggle={toggleSidebar}
                    header={
                        <ExpandedOnly>
                            <LogoWordmark width={'120px'} />
                        </ExpandedOnly>
                    }
                    footer={
                        <div className="flex w-full border-t border-border px-2 py-4">
                            <UserProfilePicture
                                className="h-10 w-10"
                                first_name={user?.firstName}
                                last_name={user?.lastName}
                                email={user?.email}
                                onClick={() => navigate('/account')}
                            />
                        </div>
                    }
                >
                    <VerticalTab
                        text="Dashboard"
                        icon={
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth="1.5"
                                stroke="currentColor"
                                className="size-6 shrink-0"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605"
                                />
                            </svg>
                        }
                        isActive={location.pathname === '/studio'}
                        onClick={() => navigate('/studio')}
                        className="w-full"
                    />

                    <VerticalTab
                        text="Publish"
                        icon={
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth="1.5"
                                stroke="currentColor"
                                className="size-6 shrink-0"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 10.5v6m3-3H9m4.06-7.19-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"
                                />
                            </svg>
                        }
                        isActive={location.pathname === '/publish'}
                        onClick={() => navigate('/publish')}
                        className="w-full"
                    />

                    <VerticalTab
                        text="Analytics"
                        icon={
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth="1.5"
                                stroke="currentColor"
                                className="size-6 shrink-0"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z"
                                />
                            </svg>
                        }
                        isActive={location.pathname === '/analytics'}
                        onClick={() => navigate('/analytics')}
                        className="w-full"
                    />
                </Sidebar>

                <div className="relative flex min-h-screen min-w-0 flex-1 flex-col bg-surface/50 text-foreground backdrop-blur-xl">
                    <div className="grid w-full grid-cols-1 items-center gap-3 border-b border-border bg-surface px-4 py-3 sm:grid-cols-[1fr_minmax(0,32rem)_1fr]">
                        <div className="hidden sm:block" />

                        <SearchBar className="w-full" />

                        <div className="flex justify-center sm:justify-end">
                            <Button
                                text="Upload"
                                onClick={() => navigate('/publish')}
                            />
                        </div>
                    </div>
                    <Outlet />
                </div>
            </div>
        </div>
    );
};
