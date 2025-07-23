/// <reference types="vite-plugin-svgr/client" />
import React, { useEffect, useState } from 'react';
import '@assets/css/megamenu.css';
import { Link } from 'react-router-dom';
import { UserProfileDropdown } from '@components/UserProfileDropdown';
import Notifications from '@assets/svg/notifications';
import Menu from '@assets/svg/menu';
import Logo from '@assets/svg/logo';
import { useAuthStore } from '@stores/authStore';

interface MegaMenuProps {
    classname?: string;
}

export const MegaMenu: React.FC<MegaMenuProps> = ({ classname = '' }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const user = useAuthStore((state) => state.user);

    const toggleMenu = () => {
        setIsMenuOpen(!isMenuOpen);
    };

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768) {
                setIsMenuOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    return (
        <nav
            className={`mega-container bg-opacity-40 dark:bg-opacity-60 sticky w-full bg-white backdrop-blur-lg backdrop-filter dark:bg-neutral-900 ${classname}`}
        >
            <header className="flex h-16 items-center justify-between px-4">
                <div className="flex items-center">
                    <button
                        className="block p-2 focus:outline-hidden md:hidden"
                        onClick={toggleMenu}
                    >
                        <Menu
                            width="24px"
                            height="24px"
                            classname={'dark:fill-neutral-100'}
                        />
                    </button>
                    <Link
                        to="/"
                        className={
                            'mx-6 flex items-center text-lg font-bold uppercase no-underline max-md:mx-2 dark:text-neutral-100'
                        }
                    >
                        <Logo width={'24px'} classname="mr-4" />
                        Schwarz
                    </Link>
                    <ul className="menu-items hidden items-center no-underline md:flex md:flex-row dark:text-neutral-100">
                        <li className="list-none transition-all duration-300 ease-in-out">
                            <Link
                                to="/"
                                className="flex w-full justify-between px-4 py-6 text-[14px]"
                            >
                                Home
                            </Link>
                        </li>
                        <li className="cursor-pointer list-none transition-all duration-300 ease-in-out">
                            <p className="flex w-full justify-between px-4 py-6 text-[14px] after:ml-[5px] after:opacity-80 after:content-['\25BE'] hover:after:content-['\25B4']">
                                Mega Menu
                            </p>
                            <div className="mega-menu invisible absolute top-[65px] left-0 w-screen border-t border-t-white opacity-0 [transition:all_0.4s_ease-out_0s,_visibility_0.1s_linear_0s] dark:border-t-neutral-600">
                                <div className="w-full justify-between gap-4 bg-gray-50 p-4 [box-shadow:rgba(0,_0,_0,_0.1)_0px_1px_3px_0px,_rgba(0,_0,_0,_0.06)_0px_1px_2px_0px] dark:bg-neutral-800">
                                    <div className="col">
                                        <section></section>
                                    </div>
                                </div>
                            </div>
                        </li>
                        <li className="list-none transition-all duration-300 ease-in-out">
                            <Link
                                to="/studio"
                                className="flex w-full justify-between px-4 py-6 text-[14px]"
                            >
                                Studio
                            </Link>
                        </li>
                    </ul>
                    <div
                        className={`absolute top-[65px] left-0 w-screen border-t border-t-white transition-all duration-400 ease-out dark:border-t-neutral-700 ${isMenuOpen ? 'visible opacity-100' : 'invisible opacity-0'}`}
                    >
                        <div className="w-full justify-between gap-4 bg-gray-50 p-4 [box-shadow:rgba(0,_0,_0,_0.1)_0px_1px_3px_0px,_rgba(0,_0,_0,_0.06)_0px_1px_2px_0px] dark:bg-neutral-800">
                            <div className="col">
                                <section></section>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="mr-4 flex items-center sm:mr-12">
                    {isAuthenticated ? (
                        <div className="flex items-center gap-8">
                            <Notifications
                                height="24px"
                                width="24px"
                                classname="hidden sm:block dark:fill-neutral-50"
                            />
                            {user && (
                                <UserProfileDropdown
                                    first_name={user.firstName}
                                    last_name={user.lastName}
                                    email={user.email}
                                />
                            )}
                        </div>
                    ) : (
                        <div>
                            <Link
                                to="/login"
                                className="px-4 py-2 transition-all duration-300 ease-in-out hover:text-blue-500 dark:text-neutral-100"
                            >
                                Login
                            </Link>
                            <Link
                                to="/signup"
                                className="ml-4 rounded-md bg-black px-4 py-2 text-white transition-all duration-300 ease-in-out hover:shadow-[rgba(0,_0,_0,_0.4)_0px_30px_90px] dark:bg-neutral-200 dark:text-black"
                            >
                                Signup
                            </Link>
                        </div>
                    )}
                </div>
            </header>
        </nav>
    );
};
