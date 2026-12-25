import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Tab } from './Tab';
import LeftArrow from '../assets/svg/leftarrow';
import RightArrow from '../assets/svg/rightarrow';

interface TabItem {
    icon: React.ReactNode;
    text: string;
}

interface HorizontalTabsBarProps {
    className?: string;
    tabs: TabItem[];
    activeTab: number;
    setActiveTab: (index: number) => void;
}

export const HorizontalTabsBar: React.FC<HorizontalTabsBarProps> = ({
    className = '',
    tabs,
    activeTab,
    setActiveTab,
}) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [showLeftArrow, setShowLeftArrow] = useState(false);
    const [showRightArrow, setShowRightArrow] = useState(false);

    const updateArrows = useCallback(() => {
        const container = containerRef.current;

        if (!container) return;

        const { scrollLeft, scrollWidth, clientWidth } = container;

        setShowLeftArrow(scrollLeft > 1);
        setShowRightArrow(scrollLeft + clientWidth < scrollWidth - 1);
    }, []);

    useEffect(() => {
        const container = containerRef.current;

        if (!container) return;

        updateArrows();

        const resizeObserver = new ResizeObserver(updateArrows);
        resizeObserver.observe(container);

        window.addEventListener('resize', updateArrows);

        return () => {
            resizeObserver.disconnect();
            window.removeEventListener('resize', updateArrows);
        };
    }, [updateArrows, tabs.length]);

    useEffect(() => {
        const activeTabText = tabs[activeTab]?.text;

        if (activeTabText) {
            document.title = `${activeTabText} | Spixord`;
        }
    }, [activeTab, tabs]);

    const scrollLeft = () => {
        containerRef.current?.scrollBy({
            left: -200,
            behavior: 'smooth',
        });
    };

    const scrollRight = () => {
        containerRef.current?.scrollBy({
            left: 200,
            behavior: 'smooth',
        });
    };

    return (
        <div className={`relative w-full ${className}`}>
            {showLeftArrow && (
                <button
                    type="button"
                    onClick={scrollLeft}
                    aria-label="Scroll tabs left"
                    className="absolute top-1/2 left-0 z-10 ml-2 -translate-y-1/2 rounded-full border border-border bg-surface-raised p-2 text-foreground shadow-card transition-colors hover:bg-surface-muted"
                >
                    <LeftArrow
                        width="24px"
                        height="24px"
                        className="fill-current"
                    />
                </button>
            )}

            <div
                ref={containerRef}
                className="scrollbar-hide flex overflow-x-auto"
                onScroll={updateArrows}
            >
                {tabs.map((tab, index) => (
                    <Tab
                        key={`${tab.text}-${index}`}
                        icon={tab.icon}
                        text={tab.text}
                        isActive={index === activeTab}
                        onClick={() => setActiveTab(index)}
                    />
                ))}
            </div>

            {showRightArrow && (
                <button
                    type="button"
                    onClick={scrollRight}
                    aria-label="Scroll tabs right"
                    className="absolute top-1/2 right-0 z-10 mr-2 -translate-y-1/2 rounded-full border border-border bg-surface-raised p-2 text-foreground shadow-card transition-colors hover:bg-surface-muted"
                >
                    <RightArrow
                        width="24px"
                        height="24px"
                        className="fill-current"
                    />
                </button>
            )}
        </div>
    );
};
