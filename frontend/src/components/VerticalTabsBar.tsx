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
    classname: string;
    tabs: Tab[];
    activeTab: [number, number];
    setActiveTab: (tab: [number, number]) => void;
}

export const VerticalTabsBar: React.FC<VerticalTabsBarProps> = ({
    classname,
    tabs,
    activeTab,
    setActiveTab,
}) => {
    return (
        <div className={'flex flex-col ' + classname}>
            {tabs.map((tab, tabIndex) => (
                <div
                    key={tabIndex}
                    className="mb-8 rounded-lg bg-white py-2 shadow-md dark:bg-neutral-900"
                >
                    <div
                        className={
                            'mb-3 border-b border-neutral-300 font-bold text-neutral-900 dark:border-neutral-700'
                        }
                    >
                        <p className={'px-4 pb-2 dark:text-neutral-100'}>
                            {tab.text}
                        </p>
                    </div>
                    {tab.subtabs.map((subtab, subtabIndex) => (
                        <VerticalTab
                            key={subtabIndex}
                            classname={'text-sm'}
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
            ))}
        </div>
    );
};
