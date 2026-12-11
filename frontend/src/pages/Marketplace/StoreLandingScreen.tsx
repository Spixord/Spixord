import React, { JSX, useEffect, useState } from 'react';
import { MegaMenu } from '@layouts/MegaMenu';
import { Heading } from '@components/Heading';
import { HorizontalTabsBar } from '@components/HorizontalTabsBar';
import Model from '@assets/svg/model';
import Texture from '@assets/svg/texture';
import Rig from '@assets/svg/rig';
import Addon from '@assets/svg/addon';
import SearchBar from '@components/SearchBar';
import { AnimatePresence, motion } from 'framer-motion';
import { SubHeading } from '@components/SubHeading';
import '@assets/css/tabsbar.css';
import Hdri from '@assets/svg/hdri';
import { Text } from '@components/Text';
import { AssetGrid } from '@pages/Marketplace/components/AssetGrid';

interface Tab {
    text: string;
    tagline: string;
    icon: JSX.Element;
    assetType: string;
    noun: string;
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
            noun: 'models',
        },
        {
            text: 'Textures',
            tagline:
                'Transform your creations with premium textures, available in all major formats to suit your needs.',
            icon: <Texture width={'24px'} height={'24px'} />,
            assetType: 'texture',
            noun: 'textures',
        },
        {
            text: 'HDRIs',
            tagline:
                'Illuminate your scenes with stunning HDRI environments, compatible with a wide range of 3D softwares.',
            icon: <Hdri width={'24px'} height={'24px'} />,
            assetType: 'hdri',
            noun: 'HDRIs',
        },
        {
            text: 'Rigs',
            tagline:
                'Animate with ease using versatile and robust rigs, designed for seamless integration in any platform.',
            icon: <Rig width={'24px'} height={'24px'} />,
            assetType: 'rig',
            noun: 'rigs',
        },
        {
            text: 'Plugins',
            tagline:
                'Enhance your toolkit with powerful, reliable plugins available for the most popular 3D softwares for 3D design.',
            icon: <Addon width={'24px'} height={'24px'} />,
            assetType: 'plugins',
            noun: 'plugins',
        },
    ];

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <Text color="muted" size="sm">
                    Loading marketplace...
                </Text>
            </div>
        );
    }

    const currentTab = tabs[activeTab];

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <div className="sticky top-0 z-20 bg-background">
                <MegaMenu />
                <div className={'flex justify-between'}>
                    <HorizontalTabsBar
                        className="w-3/4 border-b border-border bg-surface-muted"
                        tabs={tabs}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                    />
                    <div className="hidden w-1/4 items-center border-b border-border bg-surface-muted md:flex">
                        <SearchBar />
                    </div>
                </div>
            </div>
            <div className="flex w-full flex-col items-center bg-background">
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
                            className={'mt-16'}
                            level={1}
                            variant={'page'}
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
                            className={'mx-8 mt-4 text-center'}
                            variant="muted"
                        />
                    </motion.div>
                </AnimatePresence>
                <AssetGrid
                    key={currentTab.assetType}
                    assetType={currentTab.assetType}
                    title={currentTab.text}
                    noun={currentTab.noun}
                />
            </div>
        </div>
    );
};

export default Store;
