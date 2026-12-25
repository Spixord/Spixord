import React from 'react';
import { VerticalTab } from './VerticalTab';

interface SubTab {
    text: string;
    icon: React.ReactNode;
}

interface Tab {
    text: string;
    subtabs: SubTab[];
}

interface VerticalTabsBarProps {
    className?: string;
    tabs: Tab[];
    activeTab: [number, number];
    setActiveTab: (tab: [number, number]) => void;
}

export const VerticalTabsBar: React.FC<VerticalTabsBarProps> = ({
    className = '',
    tabs,
    activeTab,
    setActiveTab,
}) => {
    return (
        <nav
            aria-label="Settings navigation"
            className={`flex flex-col gap-4 ${className}`}
        >
            {tabs.map((tab, tabIndex) => (
                <section
                    key={`${tab.text}-${tabIndex}`}
                    className="rounded-card border border-border bg-card py-2 shadow-card"
                >
                    <h3 className="mb-2 border-b border-border px-4 pb-2 font-sans text-sm font-semibold text-foreground">
                        {tab.text}
                    </h3>

                    <div className="flex flex-col gap-1 px-2">
                        {tab.subtabs.map((subtab, subtabIndex) => (
                            <VerticalTab
                                key={`${subtab.text}-${subtabIndex}`}
                                className="text-sm"
                                icon={subtab.icon}
                                text={subtab.text}
                                isActive={
                                    tabIndex === activeTab[0] &&
                                    subtabIndex === activeTab[1]
                                }
                                onClick={() =>
                                    setActiveTab([tabIndex, subtabIndex])
                                }
                            />
                        ))}
                    </div>
                </section>
            ))}
        </nav>
    );
};
