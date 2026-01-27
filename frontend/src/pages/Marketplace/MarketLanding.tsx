import React, { JSX, useEffect, useState } from 'react';
import { MegaMenu } from '@layouts/MegaMenu';
import { Heading } from '@components/Heading';
import { HorizontalTabsBar } from '@components/HorizontalTabsBar';
import Model from '@assets/svg/model';
import Texture from '@assets/svg/texture';
import Rig from '@assets/svg/rig';
import Addon from '@assets/svg/addon';
import SearchBar from '@components/SearchBar';
import { ModelsPage } from './components/ModelsPage';
import { TexturesPage } from './components/TexturesPage';
import { HDRIsPage } from './components/HDRIsPage';
import { RigsPage } from './components/RigsPage';
import { AddonsPage } from './components/AddonsPage';
import { AnimatePresence, motion } from 'framer-motion';
import { SubHeading } from '@components/SubHeading';
import '@assets/css/tabsbar.css';
import Hdri from '@assets/svg/hdri';

interface Tab {
    text: string;
    tagline: string;
    icon: JSX.Element;
    assetType: string; // Add asset type for query
}

const Store: React.FC = () => {
    const [activeTab, setActiveTab] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        setLoading(false);
    }, []);

    const tabs: Tab[] = [
        {
            text: 'Models',
            tagline:
                'Explore a collection of stable, high-quality 3D models in a variety of file formats for every project.',
            icon: <Model width={'24px'} height={'24px'} />,
            assetType: 'model',
        },
        {
            text: 'Textures',
            tagline:
                'Transform your creations with premium textures, available in all major formats to suit your needs.',
            icon: <Texture width={'24px'} height={'24px'} />,
            assetType: 'texture',
        },
        {
            text: 'HDRIs',
            tagline:
                'Illuminate your scenes with stunning HDRI environments, compatible with a wide range of 3D softwares.',
            icon: <Hdri width={'24px'} height={'24px'} />,
            assetType: 'hdri',
        },
        {
            text: 'Rigs',
            tagline:
                'Animate with ease using versatile and robust rigs, designed for seamless integration in any platform.',
            icon: <Rig width={'24px'} height={'24px'} />,
            assetType: 'rig',
        },
        {
            text: 'Addons',
            tagline:
                'Enhance your toolkit with powerful, reliable addons available for the most popular 3D softwares for 3D design.',
            icon: <Addon width={'24px'} height={'24px'} />,
            assetType: 'addon',
        },
    ];

    if (loading) {
        return <div>Loading...</div>;
    }

    const currentTab = tabs[activeTab];

    return (
        <div className="flex min-h-screen flex-col dark:bg-neutral-900">
            <div className="sticky top-0 z-20 bg-white dark:bg-neutral-900">
                <MegaMenu classname={'z-10'} />
                <div className={'flex justify-between'}>
                    <HorizontalTabsBar
                        classname={
                            'w-3/4 border-b border-b-neutral-200 bg-neutral-50 dark:border-b-neutral-600 dark:bg-neutral-800'
                        }
                        tabs={tabs}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                    />
                    <div
                        className={
                            'hidden w-1/4 border-b border-b-neutral-200 bg-neutral-50 md:flex md:items-center dark:border-b-neutral-600 dark:bg-neutral-800'
                        }
                    >
                        <SearchBar />
                    </div>
                </div>
            </div>
            <div
                className={
                    'flex w-full flex-col items-center dark:bg-neutral-900'
                }
            >
                <AnimatePresence mode={'wait'}>
                    <motion.div
                        key={currentTab.text}
                        initial={{ opacity: 0, y: 35 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -35 }}
                        transition={{ duration: 0.25 }}
                    >
                        <Heading
                            text={currentTab.text}
                            classname={
                                'mt-16 text-6xl max-md:text-3xl dark:text-neutral-300'
                            }
                        />
                    </motion.div>
                    <motion.div
                        key={currentTab.tagline}
                        initial={{ opacity: 0, y: 35 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -35 }}
                        transition={{ duration: 0.25, delay: 0.2 }}
                    >
                        <SubHeading
                            text={currentTab.tagline}
                            classname={
                                'mx-8 mt-4 text-center text-lg text-neutral-400 dark:text-neutral-500'
                            }
                        />
                    </motion.div>
                </AnimatePresence>
                {currentTab.text === 'Models' && (
                    <ModelsPage assetType={currentTab.assetType} />
                )}
                {currentTab.text === 'Textures' && (
                    <TexturesPage assetType={currentTab.assetType} />
                )}
                {currentTab.text === 'HDRIs' && (
                    <HDRIsPage assetType={currentTab.assetType} />
                )}
                {currentTab.text === 'Rigs' && (
                    <RigsPage assetType={currentTab.assetType} />
                )}
                {currentTab.text === 'Addons' && (
                    <AddonsPage assetType={currentTab.assetType} />
                )}
            </div>
        </div>
    );
};

export default Store;
