import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PreferencesContext } from '@contexts/PreferencesContext';
import { AnimatePresence, motion } from 'framer-motion';
import Account from '@assets/svg/account';
import Cart from '@assets/svg/cart';
import { UserProfilePicture } from './UserProfilePicture';
import LightMode from '@assets/svg/lightmode';
import DarkMode from '@assets/svg/darkmode';
import Logout from '@assets/svg/logout';
import { logoutUser } from '@graphql/mutations/LogoutMutation';
import { useAuthStore } from '@stores/authStore';

interface UserProfileDropdownProps {
    first_name: string;
    last_name: string;
    email: string;
}

export const UserProfileDropdown: React.FC<UserProfileDropdownProps> = ({
    first_name,
    last_name,
    email,
}) => {
    const preferencesContext = useContext(PreferencesContext);
    if (!preferencesContext) {
        throw new Error(
            'UserProfileDropdown must be used within a PreferencesProvider'
        );
    }

    const { darkMode, toggleDarkMode } = preferencesContext;
    const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
    const dropdownRef = useRef<HTMLDivElement | null>(null);

    // Get the clearAuth method from our auth store
    const clearAuth = useAuthStore((state) => state.clearAuth);

    const toggleDropdown = () => {
        setIsDropdownOpen((prev) => !prev);
    };

    const handleClickOutside = (event: MouseEvent) => {
        if (
            dropdownRef.current &&
            !dropdownRef.current.contains(event.target as Node)
        ) {
            setIsDropdownOpen(false);
        }
    };

    useEffect(() => {
        if (isDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isDropdownOpen]);

    const handleLogout = () => {
        logoutUser(
            (response) => {
                if (!response.logout?.success) {
                    console.error('Logout was not confirmed by the server');
                    return;
                }
                clearAuth();
                // Full reload: drops the Relay store, so no cached data from this
                // user survives into the next session.
                window.location.assign('/login');
            },
            (error) => {
                console.error('Logout failed:', error);
            }
        );
    };

    return (
        <div className="relative z-10 font-sans" ref={dropdownRef}>
            <UserProfilePicture
                className={'h-10 w-10'}
                first_name={first_name}
                last_name={last_name}
                email={email}
                onClick={toggleDropdown}
            />

            <AnimatePresence>
                {isDropdownOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 50 }}
                        transition={{ duration: 0.3 }}
                        className="absolute right-0 z-30 mt-2 w-64 rounded-2xl bg-white shadow-lg dark:bg-neutral-800 dark:text-neutral-200"
                    >
                        <div className="flex items-center justify-between p-4">
                            <div>
                                <p className="dark:text-neutral-200">
                                    <b>
                                        {first_name} {last_name}
                                    </b>
                                </p>
                                <p
                                    title={email}
                                    className="max-w-40 truncate overflow-hidden text-sm text-neutral-400"
                                >
                                    {email}
                                </p>
                            </div>
                            <div>
                                <label className="relative inline-flex cursor-pointer flex-col">
                                    <input
                                        type="checkbox"
                                        value=""
                                        className="peer sr-only"
                                        checked={darkMode}
                                        onChange={toggleDarkMode}
                                    />
                                    <div className="peer flex h-11 w-6 items-center justify-center rounded-full bg-neutral-200 peer-checked:bg-neutral-600 peer-focus:outline-hidden after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-y-full peer-checked:after:border-white dark:border-gray-600">
                                        {darkMode ? (
                                            <LightMode
                                                classname="absolute top-[4px] z-10 fill-neutral-100 transition-opacity peer-checked:opacity-0"
                                                width={'16px'}
                                            />
                                        ) : (
                                            <DarkMode
                                                classname="absolute bottom-[4px] z-10 fill-neutral-700 transition-opacity peer-checked:opacity-100"
                                                width={'16px'}
                                            />
                                        )}
                                    </div>
                                </label>
                            </div>
                        </div>
                        <hr className="mx-4 dark:border-neutral-700" />
                        <div className="flex w-full flex-col p-2">
                            <Link
                                className="m-2 flex gap-2"
                                aria-current="page"
                                to="/account"
                            >
                                <Account
                                    width={'24px'}
                                    classname="fill-neutral-500"
                                />
                                My Account
                            </Link>
                            <Link
                                className="m-2 flex gap-2"
                                aria-current="page"
                                to="/cart"
                            >
                                <Cart
                                    width={'24px'}
                                    classname="fill-neutral-500"
                                />
                                My Cart
                            </Link>
                        </div>
                        <hr className="mx-4 dark:border-neutral-700" />
                        <div className="my-2 flex flex-col">
                            <div
                                className="flex cursor-pointer gap-2 px-4 py-2"
                                role="button"
                                tabIndex={0}
                                aria-current="page"
                                onClick={handleLogout}
                                onKeyDown={(e) =>
                                    e.key === 'Enter' && handleLogout()
                                }
                            >
                                <Logout
                                    width="24px"
                                    classname="fill-neutral-500"
                                />
                                Log Out
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
