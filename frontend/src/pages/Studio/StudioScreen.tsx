import React, { useEffect, useRef, useState } from 'react';
import Logo from '@assets/svg/logo';
import Google from '@assets/svg/google';
import Apple from '@assets/svg/apple';
import Rig from '@assets/svg/rig';
import Hdri from '@assets/svg/hdri';
import Search from '@assets/svg/search';
import Addon from '@assets/svg/addon';
import gsap from 'gsap';
import RightArrow from '@assets/svg/rightarrow';
import { Heading } from '@components/Heading';
import { useLocation, useNavigate } from 'react-router-dom';
import { UserProfilePicture } from '@components/UserProfilePicture';

// Visibility Service
class VisibilityService {
    private visibilityMap: Map<string, boolean> = new Map();

    register(id: string, isVisible: boolean = false): void {
        this.visibilityMap.set(id, isVisible);
    }

    toggle(id: string): boolean {
        if (this.visibilityMap.has(id)) {
            const newValue = !this.visibilityMap.get(id)!;
            this.visibilityMap.set(id, newValue);
            return newValue;
        } else {
            console.warn(`ID ${id} not found. Please register it first.`);
            return false;
        }
    }

    isVisible(id: string): boolean {
        return this.visibilityMap.get(id) || false;
    }
}

const StudioScreen = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;
    const leftTargetRef = useRef<HTMLDivElement>(null);
    const leftContentRef = useRef<HTMLDivElement>(null);

    const [visibility, setVisibility] = useState({ leftSideBar: true });
    const visibilityService = useRef(new VisibilityService()).current;

    // Register sidebar once
    useEffect(() => {
        visibilityService.register('leftSideBar', visibility.leftSideBar);
    }, []);

    const toggleSidebar = () => {
        const isVisible = visibilityService.toggle('leftSideBar');
        setVisibility((prev) => ({ ...prev, leftSideBar: isVisible }));

        const sidebar = leftTargetRef.current;
        const content = leftContentRef.current;

        if (!sidebar || !content) return;

        const tl = gsap.timeline();
        tl.to(sidebar, {
            width: isVisible ? 200 : 100,
            duration: 0.3,
            ease: 'power2.inOut',
        });
        tl.to(
            content,
            {
                opacity: isVisible ? 1 : 0,
                duration: 0.2,
                ease: 'power2.inOut',
            },
            '<' // run at the same time
        );
    };

    return (
        <div className="h-screen w-full bg-black">
            <div className="flex h-full w-full gap-8">
                {/* Left Sidebar */}
                <div
                    ref={leftTargetRef}
                    className={`flex h-full flex-col items-center justify-between overflow-hidden border-r border-gray-600 bg-neutral-900 p-3 text-white transition-all duration-300`}
                    style={{ width: visibility.leftSideBar ? 200 : 100 }}
                >
                    <div className="flex items-center gap-3 p-3">
                        <Logo width="24px" />
                        {visibility.leftSideBar && (
                            <span className="overflow-hidden text-lg font-bold whitespace-nowrap transition-all duration-300">
                                My Studio
                            </span>
                        )}
                    </div>
                    {/*onClick={() => {
                                    navigate('/studio');
                                }}*/}
                    <div className="space-y-4">
                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${
                                currentPath === '/studio' ? 'bg-white/10' : ''
                            }`}
                            onClick={() => {
                                navigate('/studio');
                            }}
                        >
                            <Google width="32px" className="fill-white" />
                            {visibility.leftSideBar && (
                                <span
                                    className={`text-lg font-bold whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/studio'
                                            ? 'text-blue-400'
                                            : ''
                                    }`}
                                >
                                    Dashboard
                                </span>
                            )}
                        </div>

                        <div
                            className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors ${
                                currentPath === '/publish' ? 'bg-white/10' : ''
                            }`}
                            onClick={() => {
                                navigate('/publish');
                            }}
                        >
                            <Apple width="32px" classname="fill-white" />
                            {visibility.leftSideBar && (
                                <span
                                    className={`text-lg font-bold whitespace-nowrap transition-all duration-300 ${
                                        currentPath === '/publish'
                                            ? 'text-blue-400'
                                            : ''
                                    }`}
                                >
                                    Publish
                                </span>
                            )}
                        </div>
                        <Rig width="32px" height="32px" />
                        <Hdri width="32px" height="32px" />
                    </div>
                    <div className="py-5">
                        {/*<Account width="40px" classname="fill-white" />*/}
                        <UserProfilePicture
                            classname={'h-10 w-10'}
                            first_name={'P'}
                            last_name={'S'}
                            onClick={''}
                        />
                    </div>
                </div>
                <div>
                    <button onClick={toggleSidebar}>
                        <RightArrow width={'24px'} classname={'fill-white'} />
                    </button>
                </div>

                {/* Right Section */}
                <div className="flex w-full flex-col gap-8 p-3">
                    <div className="relative flex w-full items-center justify-between py-3 text-white">
                        <div className="text-2xl font-bold">WELCOME, USER</div>
                        <div className="flex max-w-full gap-x-2 rounded-xl bg-gray-800 p-3">
                            <label htmlFor="gsearch">
                                <Search
                                    width="24px"
                                    height="24px"
                                    classname={''}
                                />
                            </label>
                            <input
                                type="search"
                                id="gsearch"
                                placeholder="Search"
                                className="text-black outline-none"
                            />
                        </div>
                        <button
                            className="mr-2 cursor-pointer rounded-xl border-t border-l border-white/50 bg-white/10 px-6 py-3 backdrop-blur-xs"
                            onClick={() => {
                                navigate('/publish');
                            }}
                        >
                            Add Model+
                        </button>
                    </div>

                    <div className={'flex gap-3'}>
                        <div
                            className={'flex gap-6 rounded-3xl bg-gray-800 p-3'}
                        >
                            <div
                                className={
                                    'flex flex-col gap-1 p-3 text-lg font-bold tracking-widest text-white'
                                }
                            >
                                <span className={'flex justify-center'}>
                                    TOTAL
                                </span>
                                <span>ASSETS ADDED: 60</span>
                                <span>REVENUE EARNED: $1000</span>
                                <span>VIEWS: 5000</span>
                            </div>
                            <div className={'p-3'}>
                                <Addon width={'24px'} height={'24px'} />
                            </div>
                        </div>
                        <div
                            className={'flex gap-6 rounded-3xl bg-gray-800 p-3'}
                        >
                            <div
                                className={
                                    'flex flex-col gap-1 p-3 text-lg font-bold tracking-widest text-white'
                                }
                            >
                                <span className={'flex justify-center'}>
                                    THIS MONTH
                                </span>
                                <span>ASSETS ADDED: 60</span>
                                <span>REVENUE EARNED: $1000</span>
                                <span>VIEWS: 5000</span>
                            </div>
                            <div className={'p-3'}>
                                <Addon width={'24px'} height={'24px'} />
                            </div>
                        </div>
                    </div>
                    <div
                        className={
                            'flex w-full gap-6 rounded-3xl border border-neutral-600 p-3'
                        }
                    >
                        <div
                            className={
                                'flex w-full flex-col gap-1 p-3 text-lg font-bold tracking-widest text-white'
                            }
                        >
                            <Heading
                                text={'YOUR MODELS'}
                                classname={'w-full text-center'}
                            />
                            <div className="flex max-w-full gap-x-2 rounded-xl bg-gray-800 p-3">
                                <label htmlFor="gsearch">
                                    <Search
                                        width="24px"
                                        height="24px"
                                        classname={''}
                                    />
                                </label>
                                <input
                                    type="search"
                                    id="gsearch"
                                    placeholder="Search"
                                    className="text-black outline-none"
                                />
                            </div>
                            <div className={'grid grid-cols-4 gap-2'}>
                                <div
                                    className={'border border-neutral-600 p-3'}
                                >
                                    <div className={'flex flex-col'}>
                                        <span>MODEL</span>
                                        <span>VIEWS: 10K</span>
                                        <span>REVENUE EARNED: 10K</span>
                                    </div>
                                </div>
                                <div
                                    className={'border border-neutral-600 p-3'}
                                >
                                    <div className={'flex flex-col'}>
                                        <span>MODEL</span>
                                        <span>VIEWS: 10K</span>
                                        <span>REVENUE EARNED: 10K</span>
                                    </div>
                                </div>
                                <div
                                    className={'border border-neutral-600 p-3'}
                                >
                                    <div className={'flex flex-col'}>
                                        <span>MODEL</span>
                                        <span>VIEWS: 10K</span>
                                        <span>REVENUE EARNED: 10K</span>
                                    </div>
                                </div>
                                <div
                                    className={'border border-neutral-600 p-3'}
                                >
                                    <div className={'flex flex-col'}>
                                        <span>MODEL</span>
                                        <span>VIEWS: 10K</span>
                                        <span>REVENUE EARNED: 10K</span>
                                    </div>
                                </div>
                                <div
                                    className={'border border-neutral-600 p-3'}
                                >
                                    <div className={'flex flex-col'}>
                                        <span>MODEL</span>
                                        <span>VIEWS: 10K</span>
                                        <span>REVENUE EARNED: 10K</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudioScreen;
