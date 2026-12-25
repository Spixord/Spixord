import React, { ReactNode, useEffect, useRef } from 'react';
import '@assets/css/sidebar.css';
import Cross from '@assets/svg/cross';
import Menu from '@assets/svg/menu';
import { SidebarProvider } from './SidebarContext';

interface OverlayProps {
    variant?: 'overlay';
    isOpen: boolean;
    closeSidebar: () => void;
    children?: ReactNode;
}

interface CollapsibleProps {
    variant: 'collapsible';
    isExpanded: boolean;
    onToggle: () => void;
    header?: ReactNode;
    footer?: ReactNode;
    children?: ReactNode;
}

type SidebarProps = OverlayProps | CollapsibleProps;

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

const OverlaySidebar: React.FC<OverlayProps> = ({
    isOpen,
    closeSidebar,
    children,
}) => {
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

                <div className="sidebar-content p-6">{children}</div>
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

const CollapsibleSidebar: React.FC<CollapsibleProps> = ({
    isExpanded,
    onToggle,
    header,
    footer,
    children,
}) => (
    <SidebarProvider value={{ isExpanded }}>
        <div
            className={`sticky top-0 z-20 h-screen shrink-0 transition-[width] duration-300 ease-in-out ${
                isExpanded ? 'w-[250px]' : 'w-16'
            }`}
        >
            <aside className="flex h-full w-full flex-col justify-between overflow-hidden border-r border-border bg-surface text-foreground shadow-sm backdrop-blur-2xl">
                <div
                    className={`flex items-center py-2 ${
                        isExpanded ? 'justify-between pr-2' : 'justify-center'
                    }`}
                >
                    {header}
                    <button
                        type="button"
                        onClick={onToggle}
                        aria-label={
                            isExpanded ? 'Collapse sidebar' : 'Expand sidebar'
                        }
                        aria-expanded={isExpanded}
                        className="rounded-full p-1 text-foreground transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <Menu
                            width="24px"
                            height="24px"
                            className="dark:fill-neutral-100"
                        />
                    </button>
                </div>
                <nav
                    aria-label="Sidebar navigation"
                    className="flex w-full flex-col gap-2 px-2"
                >
                    {children}
                </nav>
                <div className={`flex ${isExpanded ? '' : 'justify-center'}`}>
                    {footer}
                </div>
            </aside>
        </div>
    </SidebarProvider>
);

const Sidebar: React.FC<SidebarProps> = (props) =>
    props.variant === 'collapsible' ? (
        <CollapsibleSidebar {...props} />
    ) : (
        <OverlaySidebar {...props} />
    );

export default Sidebar;
