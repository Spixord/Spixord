import React, { useEffect, useRef, useState } from 'react';
import { Tab } from './Tab';
import LeftArrow from '../assets/svg/leftarrow';
import RightArrow from '../assets/svg/rightarrow';

interface TabItem {
    icon: React.ReactNode;
    text: string;
}

interface HorizontalTabsBarProps {
    classname?: string;
    tabs: TabItem[];
    activeTab: number;
    setActiveTab: (index: number) => void;
}

export const HorizontalTabsBar: React.FC<HorizontalTabsBarProps> = ({
    classname = '',
    tabs,
    activeTab,
    setActiveTab,
}) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [showLeftArrow, setShowLeftArrow] = useState<boolean>(false);
    const [showRightArrow, setShowRightArrow] = useState<boolean>(false);

    useEffect(() => {
        const updateArrows = () => {
            if (containerRef.current) {
                const { scrollLeft, scrollWidth, clientWidth } =
                    containerRef.current;
                setShowLeftArrow(scrollLeft > 0);
                setShowRightArrow(scrollLeft + clientWidth < scrollWidth);
            }
        };

        updateArrows();

        window.addEventListener('resize', updateArrows);
        return () => window.removeEventListener('resize', updateArrows);
    }, []);

    const scrollLeft = () => {
        if (containerRef.current) {
            containerRef.current.scrollBy({ left: -200, behavior: 'smooth' });
        }
    };

    const scrollRight = () => {
        if (containerRef.current) {
            containerRef.current.scrollBy({ left: 200, behavior: 'smooth' });
        }
    };

    const updateTab = () => {
        document.title = `${tabs[activeTab].text} | Spixord`;
    };

    return (
        <div className={`relative w-full ${classname}`}>
            {showLeftArrow && (
                <button
                    onClick={scrollLeft}
                    className="absolute top-1/2 left-0 z-10 ml-2 -translate-y-1/2 transform rounded-full bg-white p-2 shadow-md"
                >
                    <LeftArrow
                        width={'24px'}
                        height={'24px'}
                        classname={'fill-black'}
                    />
                </button>
            )}
            <div
                ref={containerRef}
                className="scrollbar-hide flex overflow-x-auto"
                onScroll={() => {
                    const { scrollLeft, scrollWidth, clientWidth } =
                        containerRef.current!;
                    setShowLeftArrow(scrollLeft > 0);
                    setShowRightArrow(scrollLeft + clientWidth < scrollWidth);
                }}
            >
                {tabs.map((tab, index) => (
                    <Tab
                        key={index}
                        classname="shrink-0 text-sm"
                        icon={tab.icon}
                        text={tab.text}
                        isActive={index === activeTab}
                        onClick={() => {
                            setActiveTab(index);
                        }}
                    />
                ))}
            </div>
            {showRightArrow && (
                <button
                    onClick={scrollRight}
                    className="absolute top-1/2 right-0 z-10 mr-2 -translate-y-1/2 transform rounded-full bg-white p-2 shadow-md"
                >
                    <RightArrow
                        width={'24px'}
                        height={'24px'}
                        fillColor={'#000'}
                    />
                </button>
            )}
        </div>
    );
};
