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
                    className="mb-8 py-2 bg-white dark:bg-neutral-900 rounded-lg shadow-[rgba(50,_50,_105,_0.15)_0px_2px_5px_0px,_rgba(0,_0,_0,_0.05)_0px_1px_1px_0px]"
                >
                    <div
                        className={
                            'mb-3 text-neutral-900 font-bold border-b border-neutral-300 dark:border-neutral-700'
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
