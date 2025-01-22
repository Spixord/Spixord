import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MegaMenu } from '../../layouts/MegaMenu';
import Account from '../../assets/svg/account';
import { VerticalTabsBar } from '../../components/VerticalTabsBar';
import { AccountDetails } from './components/AccountDetails';
import OpenInNew from '../../assets/svg/openinnew';
import { useAuthStatus, useUser } from '../../contexts/AuthContext';

interface Tab {
    text: string;
    subtabs: SubTab[];
}

interface SubTab {
    text: string;
    icon: React.ReactNode;
}

const UserAccount: React.FC = () => {
    const navigate = useNavigate();
    const [activeSubTab, setActiveSubTab] = useState<[number, number]>([0, 0]);
    const [loading, setLoading] = useState(true);

    const isAuthenticated = useAuthStatus();
    const user = useUser();

    useEffect(() => {
        if (user !== null) {
            setLoading(false);
        }
    }, [user]);

    const tabs: Tab[] = [
        {
            text: 'General',
            subtabs: [
                {
                    text: 'Basic Account Details',
                    icon: (
                        <Account
                            width={'24px'}
                            height={'24px'}
                            classname={'fill-gray-500'}
                        />
                    ),
                },
                {
                    text: 'Personal Information',
                    icon: (
                        <Account
                            width={'24px'}
                            height={'24px'}
                            classname={'fill-gray-500'}
                        />
                    ),
                },
            ],
        },
        {
            text: 'More',
            subtabs: [
                {
                    text: 'Artist Profile',
                    icon: (
                        <OpenInNew
                            width={'24px'}
                            height={'24px'}
                            fillColor={'#404040'}
                        />
                    ),
                },
            ],
        },
    ];

    if (!isAuthenticated) {
        navigate('/login', { state: { from: '/account' } });
        return null;
    }

    if (loading) {
        return <div>Loading...</div>;
    }

    return (
        <div className="overflow-x-hidden">
            <MegaMenu classname="sticky backdrop-filter backdrop-blur-lg bg-opacity-70 firefox:bg-opacity-90 z-10" />
            <div className="bg-neutral-50 dark:bg-neutral-950 flex justify-center gap-8 pt-12">
                <div className="ml-4 w-1/4">
                    <VerticalTabsBar
                        tabs={tabs}
                        activeTab={activeSubTab}
                        setActiveTab={setActiveSubTab}
                        classname="w-full"
                    />
                </div>
                <div className="bg-white dark:bg-neutral-900 w-full mr-16 mb-12 rounded-lg shadow-[rgba(50,_50,_105,_0.15)_0px_2px_5px_0px,_rgba(0,_0,_0,_0.05)_0px_1px_1px_0px]">
                    {activeSubTab[0] === 0 && activeSubTab[1] === 0 && (
                        <AccountDetails user={user} />
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserAccount;
