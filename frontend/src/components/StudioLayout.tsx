// src/layouts/StudioLayout.tsx
import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import LogoWordmark from '@assets/svg/logo-wordmark';
import gsap from 'gsap';
import RightArrow from '@assets/svg/rightarrow';
import { UserProfilePicture } from '@components/UserProfilePicture';
import { useAuthStore } from '@stores/authStore';
import BackButton from '@components/BackButton';

class VisibilityService {
    private visibilityMap: Map<string, boolean> = new Map();

    register(id: string, isVisible: boolean = false): void {
        this.visibilityMap.set(id, isVisible);
    }

    toggle(id: string): boolean {
        if (this.visibilityMap.has(id)) {
            const newValue = !this.visibilityMap.get(id)!;
            this.visibilityMap.set(id, newValue);
            return newValue;
        }
        return false;
    }
}

export const StudioLayout: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;
    const leftTargetRef = useRef<HTMLDivElement>(null);
    const leftContentRef = useRef<HTMLDivElement>(null);
    const [visibility, setVisibility] = useState({ leftSideBar: true });
    const visibilityService = useRef(new VisibilityService()).current;
    const user = useAuthStore((state) => state.user);

    useEffect(() => {
        visibilityService.register('leftSideBar', visibility.leftSideBar);
    }, []);

    const toggleSidebar = () => {
        const isVisible = visibilityService.toggle('leftSideBar');
        setVisibility((prev) => ({ ...prev, leftSideBar: isVisible }));

        const sidebar = leftTargetRef.current;
        const content = leftContentRef.current;
        if (!sidebar || !content) return;

        const tl = gsap.timeline();
        tl.to(sidebar, {
            width: isVisible ? 250 : 100,
            duration: 0.3,
            ease: 'power2.inOut',
        });
        tl.to(
            content,
            { opacity: isVisible ? 1 : 0, duration: 0.2, ease: 'power2.inOut' },
            '<'
        );
    };

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-neutral-50 text-neutral-900 dark:bg-neutral-900">
            <div className="absolute -right-[100px] -bottom-[100px] h-[450px] w-[450px] rounded-full bg-[radial-gradient(circle,_#ffcf5c,_#ff9147,_#d63448,_#8e2ba0,_#3b1672,_#0b1039)] opacity-75"></div>
            <div className="absolute -top-[100px] -left-[100px] h-[450px] w-[450px] overflow-hidden rounded-full bg-[radial-gradient(circle,_#ff007f,_#ff007f,_#ff007f,_#632bff,_#632bff,_#632bff)] opacity-75" />

            <div className="z-10 flex min-h-screen w-full gap-8 backdrop-blur-3xl">
                {/* Left Sidebar */}
                <div
                    ref={leftTargetRef}
                    className={`fixed top-0 left-0 flex h-screen flex-col items-center justify-between overflow-hidden bg-neutral-50/70 text-neutral-800 transition-all duration-300 dark:bg-neutral-900/70 dark:text-neutral-50`}
                    style={{ width: visibility.leftSideBar ? 250 : 100 }}
                >
                    <BackButton
                        onClick={() => navigate(-1)}
                        baseclass="absolute top-0 left-0"
                        classname="fill-neutral-900 transition-colors duration-200 hover:fill-neutral-700 dark:fill-neutral-50 dark:hover:fill-neutral-300"
                    />
                    <LogoWordmark
                        width={'20px'}
                        classname="mt-12 mr-3 w-full p-3"
                    />
                    <div
                        className="w-full space-y-4 pl-4 dark:text-neutral-50/50"
                        ref={leftContentRef}
                    >
                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-l-lg p-2 transition-colors ${
                                currentPath === '/studio'
                                    ? 'border-r-3 border-purple-800 bg-neutral-900/10 dark:bg-neutral-50/10'
                                    : ''
                            }`}
                            onClick={() => navigate('/studio')}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth="1.5"
                                stroke="currentColor"
                                className="size-6"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605"
                                />
                            </svg>

                            {visibility.leftSideBar && (
                                <span
                                    className={`whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/studio'
                                            ? 'text-purple-600'
                                            : ''
                                    }`}
                                >
                                    Dashboard
                                </span>
                            )}
                        </div>

                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-l-lg p-2 transition-colors ${
                                currentPath === '/publish'
                                    ? 'border-r-3 border-purple-800 bg-neutral-900/10 dark:bg-neutral-50/10'
                                    : ''
                            }`}
                            onClick={() => navigate('/publish')}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth="1.5"
                                stroke="currentColor"
                                className="size-6"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 10.5v6m3-3H9m4.06-7.19-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z"
                                />
                            </svg>

                            {visibility.leftSideBar && (
                                <span
                                    className={`whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/publish'
                                            ? 'text-purple-600'
                                            : ''
                                    }`}
                                >
                                    Publish
                                </span>
                            )}
                        </div>

                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-l-lg p-2 transition-colors ${
                                currentPath === '/analytics'
                                    ? 'border-r-3 border-purple-800 bg-neutral-900/10 dark:bg-neutral-50/10'
                                    : ''
                            }`}
                            onClick={() => navigate('/analytics')}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth="1.5"
                                stroke="currentColor"
                                className="size-6"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z"
                                />
                            </svg>

                            {visibility.leftSideBar && (
                                <span
                                    className={`whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/analytics'
                                            ? 'text-purple-600'
                                            : ''
                                    }`}
                                >
                                    Analytics
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="py-5">
                        <UserProfilePicture
                            className={'h-10 w-10'}
                            first_name={user?.firstName}
                            last_name={user?.lastName}
                            email={user?.email}
                            onClick={() => navigate('/account')}
                        />
                    </div>
                </div>

                <div
                    className="fixed top-1/2 left-0 z-10 flex -translate-y-1/2 items-center transition-all duration-300"
                    style={{ left: visibility.leftSideBar ? 255 : 100 }}
                >
                    <button
                        onClick={toggleSidebar}
                        className="rounded-lg border border-neutral-900/50 bg-neutral-50 p-2 dark:border-neutral-50/50 dark:bg-neutral-900 dark:text-neutral-50"
                    >
                        <RightArrow
                            width={'24px'}
                            classname={'dark:fill-neutral-50'}
                        />
                    </button>
                </div>

                {/* Main Content Area - renders child routes */}
                <div
                    className="relative flex w-full flex-col gap-8 bg-neutral-50/60 p-6 text-neutral-800 transition-all duration-300 dark:bg-neutral-900/60 dark:text-neutral-50"
                    style={{ marginLeft: visibility.leftSideBar ? 250 : 100 }}
                >
                    <Outlet />
                </div>
            </div>
        </div>
    );
};
