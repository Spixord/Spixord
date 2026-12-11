import React, { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';

import { UserProfileDropdown } from '@components/UserProfileDropdown';
import { useAuthStore } from '@stores/authStore';

import Notifications from '@assets/svg/notifications';
import Menu from '@assets/svg/menu';
import LogoWordmark from '@assets/svg/logo-wordmark';

interface MegaMenuProps {
    className?: string;
}

const productLinks = [
    {
        title: 'Artemis',
        description: 'Your workspace for 3D creation.',
        to: '/editor',
        icon: 'layers',
    },
    {
        title: 'Product Overview',
        description: 'Discover what you can create with Artemis.',
        to: '/product',
        icon: 'box',
    },
];

const solutionLinks = [
    {
        title: 'Architecture & Visualization',
        description: 'Build immersive architectural experiences.',
        to: '/solutions/architecture',
    },
    {
        title: 'Animation & VFX',
        description: 'Create procedural 3D content and animations.',
        to: '/solutions/animation',
    },
    {
        title: 'Games & Interactive 3D',
        description: 'Develop assets and interactive environments.',
        to: '/solutions/games',
    },
];

const resourceLinks = [
    {
        title: 'Documentation',
        description: 'Learn about Artemis and its workflows.',
        to: '/docs',
    },
    {
        title: 'About Spixord',
        description: 'Learn about the company behind Artemis.',
        to: '/about',
    },
    {
        title: 'Contact',
        description: 'Get in touch with our team.',
        to: '/contact',
    },
];

export const MegaMenu: React.FC<MegaMenuProps> = ({ className = '' }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isProductMenuOpen, setIsProductMenuOpen] = useState(false);

    const menuId = useId();

    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    const user = useAuthStore((state) => state.user);

    const closeMenus = () => {
        setIsMenuOpen(false);
        setIsProductMenuOpen(false);
    };

    const toggleMobileMenu = () => {
        setIsMenuOpen((previous) => !previous);
        setIsProductMenuOpen(false);
    };

    const toggleProductMenu = () => {
        setIsProductMenuOpen((previous) => !previous);
    };

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeMenus();
            }
        };

        const handleResize = () => {
            if (window.innerWidth >= 768) {
                setIsMenuOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    const renderLinks = (
        links: typeof productLinks | typeof solutionLinks | typeof resourceLinks
    ) => (
        <div className="flex flex-col gap-1">
            {links.map((item) => (
                <Link
                    key={item.title}
                    to={item.to}
                    onClick={closeMenus}
                    className="group/link rounded-control px-3 py-3 transition-colors hover:bg-muted focus-visible:bg-muted"
                >
                    <span className="block text-sm font-semibold text-foreground transition-colors group-hover/link:text-primary">
                        {item.title}
                    </span>

                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                    </span>
                </Link>
            ))}
        </div>
    );

    return (
        <nav
            className={`sticky top-0 z-50 w-full border-b border-border bg-background/85 backdrop-blur-xl ${className}`}
        >
            <header className="relative flex h-16 items-center justify-between px-4 md:px-6">
                {/* Brand and Navigation */}
                <div className="flex h-full items-center">
                    {/* Mobile Menu Toggle */}
                    <button
                        type="button"
                        aria-label={
                            isMenuOpen
                                ? 'Close navigation menu'
                                : 'Open navigation menu'
                        }
                        aria-expanded={isMenuOpen}
                        aria-controls={`${menuId}-mobile`}
                        onClick={toggleMobileMenu}
                        className="mr-2 inline-flex size-10 items-center justify-center rounded-control text-foreground transition-colors hover:bg-muted focus-visible:outline-none md:hidden"
                    >
                        <Menu
                            width="24px"
                            height="24px"
                            className="dark:fill-neutral-100"
                        />
                    </button>

                    {/* Logo */}
                    <Link
                        to="/"
                        onClick={closeMenus}
                        aria-label="Spixord home"
                        className="mr-5 flex shrink-0 items-center"
                    >
                        <LogoWordmark width="128px" />
                    </Link>

                    {/* Desktop Navigation */}
                    <ul className="hidden h-full items-center md:flex">
                        <li className="flex h-full list-none items-center">
                            <Link
                                to="/"
                                className="flex h-full items-center px-4 text-sm font-medium text-foreground transition-colors hover:text-primary"
                            >
                                Home
                            </Link>
                        </li>

                        {/* Product Mega Menu */}
                        <li className="group/product relative flex h-full list-none items-center">
                            <button
                                type="button"
                                aria-expanded={isProductMenuOpen}
                                aria-controls={`${menuId}-product`}
                                onClick={toggleProductMenu}
                                className="flex h-full items-center gap-2 px-4 text-sm font-medium text-foreground transition-colors hover:text-primary"
                            >
                                Product
                                <span
                                    className={`text-xs transition-transform duration-200 ${
                                        isProductMenuOpen
                                            ? 'rotate-180'
                                            : 'group-hover/product:rotate-180'
                                    }`}
                                >
                                    ▾
                                </span>
                            </button>

                            {/* Mega Menu Panel */}
                            <div
                                id={`${menuId}-product`}
                                className={`pointer-events-none invisible absolute top-full left-0 w-[min(850px,calc(100vw-2rem))] translate-y-2 rounded-b-panel border border-border bg-popover p-6 text-popover-foreground opacity-0 shadow-card transition-all duration-200 ease-out group-focus-within/product:pointer-events-auto group-focus-within/product:visible group-focus-within/product:translate-y-0 group-focus-within/product:opacity-100 group-hover/product:pointer-events-auto group-hover/product:visible group-hover/product:translate-y-0 group-hover/product:opacity-100 ${
                                    isProductMenuOpen
                                        ? 'pointer-events-auto visible translate-y-0 opacity-100'
                                        : ''
                                } `}
                            >
                                <div className="grid grid-cols-3 gap-6">
                                    {/* Product */}
                                    <section>
                                        <div className="mb-4">
                                            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                                Product
                                            </h3>
                                        </div>

                                        {renderLinks(productLinks)}

                                        <Link
                                            to="/editor"
                                            onClick={closeMenus}
                                            className="mt-4 inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                                        >
                                            Open Artemis
                                            <span aria-hidden="true">→</span>
                                        </Link>
                                    </section>

                                    {/* Solutions */}
                                    <section>
                                        <div className="mb-4">
                                            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                                Solutions
                                            </h3>
                                        </div>

                                        {renderLinks(solutionLinks)}
                                    </section>

                                    {/* Resources */}
                                    <section>
                                        <div className="mb-4">
                                            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                                Discover
                                            </h3>
                                        </div>

                                        {renderLinks(resourceLinks)}
                                    </section>
                                </div>

                                {/* Bottom Strip */}
                                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                                    <p className="text-xs text-muted-foreground">
                                        Create, explore and bring your ideas to
                                        life.
                                    </p>

                                    <Link
                                        to="/about"
                                        onClick={closeMenus}
                                        className="text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
                                    >
                                        About Spixord →
                                    </Link>
                                </div>
                            </div>
                        </li>

                        <li className="flex h-full list-none items-center">
                            <Link
                                to="/studio"
                                className="flex h-full items-center px-4 text-sm font-medium text-foreground transition-colors hover:text-primary"
                            >
                                Studio
                            </Link>
                        </li>
                    </ul>
                </div>

                {/* Authentication and User Actions */}
                <div className="mr-2 flex items-center sm:mr-4">
                    {isAuthenticated ? (
                        <div className="flex items-center gap-5">
                            <button
                                type="button"
                                aria-label="Notifications"
                                className="hidden size-10 items-center justify-center rounded-control transition-colors hover:bg-muted sm:inline-flex"
                            >
                                <Notifications
                                    height="22px"
                                    width="22px"
                                    classname="dark:fill-neutral-100"
                                />
                            </button>

                            {user && (
                                <UserProfileDropdown
                                    first_name={user.firstName}
                                    last_name={user.lastName}
                                    email={user.email}
                                />
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link
                                to="/login"
                                className="rounded-control px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                            >
                                Login
                            </Link>

                            <Link
                                to="/signup"
                                className="rounded-control bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
                            >
                                Sign up
                            </Link>
                        </div>
                    )}
                </div>
            </header>

            {/* Mobile Navigation */}
            <div
                id={`${menuId}-mobile`}
                className={`absolute top-full left-0 w-full border-b border-border bg-background shadow-card transition-all duration-200 md:hidden ${
                    isMenuOpen
                        ? 'visible translate-y-0 opacity-100'
                        : 'pointer-events-none invisible -translate-y-2 opacity-0'
                } `}
                aria-hidden={!isMenuOpen}
            >
                <div className="flex flex-col gap-1 p-4">
                    <Link
                        to="/"
                        onClick={closeMenus}
                        className="rounded-control px-4 py-3 text-sm font-medium hover:bg-muted"
                    >
                        Home
                    </Link>

                    {/* Mobile Product Accordion */}
                    <div>
                        <button
                            type="button"
                            onClick={toggleProductMenu}
                            aria-expanded={isProductMenuOpen}
                            className="flex w-full items-center justify-between rounded-control px-4 py-3 text-sm font-medium hover:bg-muted"
                        >
                            Product
                            <span
                                className={`transition-transform ${
                                    isProductMenuOpen ? 'rotate-180' : ''
                                }`}
                            >
                                ▾
                            </span>
                        </button>

                        {isProductMenuOpen && (
                            <div className="mt-1 ml-3 border-l-2 border-border pl-2">
                                {renderLinks(productLinks)}
                            </div>
                        )}
                    </div>

                    {/* Mobile Solutions */}
                    <div className="px-4 py-2">
                        <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Solutions
                        </p>
                        {renderLinks(solutionLinks)}
                    </div>

                    {/* Mobile Resources */}
                    <div className="px-4 py-2">
                        <p className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            Discover
                        </p>
                        {renderLinks(resourceLinks)}
                    </div>

                    <Link
                        to="/editor"
                        onClick={closeMenus}
                        className="mt-2 rounded-control bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                    >
                        Open Artemis
                    </Link>
                </div>
            </div>
        </nav>
    );
};
