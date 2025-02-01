import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PreferencesContext } from '../contexts/PreferencesContext';
import { AnimatePresence, motion } from 'framer-motion';
import Account from '../assets/svg/account';
import Cart from '../assets/svg/cart';
import { UserProfilePicture } from './UserProfilePicture';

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

    return (
        <div className="relative z-10 font-sans" ref={dropdownRef}>
            <UserProfilePicture
                classname={'w-10 h-10'}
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
                        className="absolute right-0 mt-2 w-56 bg-white dark:bg-neutral-800 dark:text-neutral-200 rounded-lg shadow-lg"
                    >
                        <div className="p-4">
                            <p className={'dark:text-neutral-200'}>
                                <b>
                                    {first_name} {last_name}
                                </b>
                            </p>
                            <p className="text-sm text-neutral-400">{email}</p>
                        </div>
                        <hr className={'dark:border-neutral-700'} />
                        <div className="flex flex-col w-full">
                            <Link
                                className="px-4 py-2 flex"
                                aria-current="page"
                                to="/account"
                            >
                                <Account
                                    width={'24px'}
                                    height={'24px'}
                                    classname={'fill-gray-500 mr-1'}
                                />
                                My Account
                            </Link>
                            <Link
                                className="px-4 py-2 flex"
                                aria-current="page"
                                to="/cart"
                            >
                                <Cart
                                    width={'24px'}
                                    height={'24px'}
                                    classname={'fill-gray-500 mr-1'}
                                />
                                My Cart
                            </Link>
                        </div>
                        <div
                            className="px-4 py-2 flex justify-between"
                            aria-current="page"
                        >
                            <div className="flex">Dark Mode</div>
                            <label className="relative inline-flex cursor-pointer">
                                <input
                                    type="checkbox"
                                    value=""
                                    className="sr-only peer"
                                    checked={darkMode}
                                    onChange={toggleDarkMode}
                                />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-400 dark:peer-checked:bg-blue-600"></div>
                            </label>
                        </div>
                        <hr className={'dark:border-neutral-700'} />
                        <div className="flex flex-col my-2 text-rose-500">
                            <div
                                className="px-4 py-2 flex cursor-pointer"
                                aria-current="page"
                            >
                                {/* Logout SVG */}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
