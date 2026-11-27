import React, { useEffect, useRef } from 'react';
import '@assets/css/sidebar.css';
import { SubHeading } from './SubHeading';
import Cross from '@assets/svg/cross';

interface SidebarProps {
    isOpen: boolean;
    closeSidebar: () => void;
}

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

const Sidebar: React.FC<SidebarProps> = ({ isOpen, closeSidebar }) => {
    const sidebarRef = useRef<HTMLElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        const previousActiveElement =
            document.activeElement as HTMLElement | null;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = 'hidden';
        closeButtonRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeSidebar();
                return;
            }

            if (event.key !== 'Tab' || !sidebarRef.current) return;

            const focusableElements = Array.from(
                sidebarRef.current.querySelectorAll<HTMLElement>(
                    FOCUSABLE_SELECTOR
                )
            ).filter((element) => element.getClientRects().length > 0);

            if (focusableElements.length === 0) {
                event.preventDefault();
                sidebarRef.current.focus();
                return;
            }

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (event.shiftKey && document.activeElement === firstElement) {
                event.preventDefault();
                lastElement.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === lastElement
            ) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
            previousActiveElement?.focus();
        };
    }, [isOpen, closeSidebar]);

    return (
        <>
            <aside
                ref={sidebarRef}
                role="dialog"
                aria-modal={isOpen}
                aria-label="Filter options"
                aria-hidden={!isOpen}
                tabIndex={-1}
                className={`sidebar ${isOpen ? 'open' : ''}`}
            >
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <SubHeading text="Filter Options" size="lg" />

                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={closeSidebar}
                        aria-label="Close filter options"
                        tabIndex={isOpen ? 0 : -1}
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <Cross width="24px" classname="h-6 w-6 fill-current" />
                    </button>
                </div>

                <div className="sidebar-content p-6">
                    {/* Add your filter options here */}
                </div>
            </aside>

            <button
                type="button"
                aria-label="Close filter options"
                tabIndex={isOpen ? 0 : -1}
                className={`overlay ${isOpen ? 'open' : ''}`}
                onClick={closeSidebar}
            />
        </>
    );
};

export default Sidebar;
