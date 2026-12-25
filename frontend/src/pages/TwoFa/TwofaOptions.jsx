/// <reference types="vite-plugin-svgr/client" />
import React from 'react';
import { Button } from '../../components/Button';
import { SubHeading } from '../../components/SubHeading';
import { Heading } from '../../components/Heading';
import LogoWordmark from '../../assets/svg/logo-wordmark';

const TwofaForm = () => {
    return (
        <div
            className={
                'parent-container m-auto grid h-screen grid-cols-2 max-md:grid-cols-1'
            }
        >
            <div className={'tile h-full'}>
                <div
                    className={
                        'flex h-full flex-col items-center justify-center'
                    }
                >
                    <LogoWordmark width={'24px'} classname="mb-4" />
                    <Heading
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                        text={'Welcome Back'}
                        classname={'text-center text-2xl max-md:text-xl'}
                    />

                    <SubHeading
                        classname={'text-center text-neutral-400'}
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.5 }}
                        text={
                            'Choose from the available 2FA Methods to log in to your Spixord ID'
                        }
                    />

                    <div
                        className={
                            'mb-6 flex w-1/2 items-center justify-center rounded-lg border-2 border-neutral-400 duration-150 hover:border-blue-400'
                        }
                    >
                        <div
                            className={
                                'w-5/6 flex-auto flex-col items-start text-start'
                            }
                        >
                            <p className={'mt-[8px] px-4 text-base font-bold'}>
                                Email Authentication
                            </p>
                            <span
                                className={
                                    'mt-[1px] mr-2 ml-[8px] rounded-full bg-red-100 px-4 py-0.5 text-xs font-medium text-red-500'
                                }
                            >
                                Low Security
                            </span>
                            <p
                                className={
                                    'mt-[8px] mb-[8px] w-full px-4 text-xs font-medium text-neutral-400'
                                }
                            >
                                A verification code will be sent to your
                                registered email id
                            </p>
                        </div>
                        <div
                            className={
                                'w-1/6 flex-auto flex-col items-center justify-center'
                            }
                        >
                            <input
                                id="email-auth"
                                type="radio"
                                value=""
                                name="radio"
                                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:ring-offset-gray-800 dark:focus:ring-blue-600"
                            />
                        </div>
                    </div>

                    <div
                        className={
                            'mb-6 flex w-1/2 items-center justify-center rounded-lg border-2 border-neutral-400 duration-150 hover:border-blue-400'
                        }
                    >
                        <div
                            className={
                                'w-5/6 flex-auto flex-col items-start text-start'
                            }
                        >
                            <p className={'mt-[8px] px-4 text-base font-bold'}>
                                Text Authentication
                            </p>
                            <span
                                className={
                                    'mt-[1px] mr-2 ml-[8px] rounded-full bg-orange-100 px-4 py-0.5 text-xs font-medium text-orange-500'
                                }
                            >
                                Medium Security
                            </span>
                            <p
                                className={
                                    'mt-[8px] mb-[8px] w-full px-4 text-xs font-medium text-neutral-400'
                                }
                            >
                                A verification code will be sent to your
                                registered phone number
                            </p>
                        </div>
                        <div
                            className={
                                'w-1/6 flex-auto flex-col items-center justify-center'
                            }
                        >
                            <input
                                id="email-auth"
                                type="radio"
                                value=""
                                name="radio"
                                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:ring-offset-gray-800 dark:focus:ring-blue-600"
                            />
                        </div>
                    </div>

                    <div
                        className={
                            'mb-4 flex w-1/2 items-center justify-center rounded-lg border-2 border-neutral-400 duration-150 hover:border-blue-400'
                        }
                    >
                        <div
                            className={
                                'w-5/6 flex-auto flex-col items-start text-start'
                            }
                        >
                            <p className={'mt-[8px] px-4 text-base font-bold'}>
                                Mobile Authenticator Application
                            </p>
                            <span
                                className={
                                    'mt-[1px] mr-2 ml-[8px] rounded-full bg-green-100 px-4 py-0.5 text-xs font-medium text-green-500'
                                }
                            >
                                Highest Security
                            </span>
                            <p
                                className={
                                    'mt-[8px] mb-[8px] w-full px-4 text-xs font-medium text-neutral-400'
                                }
                            >
                                Verify your identity with the Google
                                Authenticator application
                            </p>
                        </div>
                        <div
                            className={
                                'w-1/6 flex-auto flex-col items-center justify-center'
                            }
                        >
                            <input
                                id="email-auth"
                                type="radio"
                                value=""
                                name="radio"
                                className="h-4 w-4 border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:ring-offset-gray-800 dark:focus:ring-blue-600"
                            />
                        </div>
                    </div>

                    <div
                        className={
                            'mb-6 flex w-1/2 flex-col items-end justify-center'
                        }
                    >
                        <Button
                            text="Next Step"
                            onClick={(e) => {
                                window.location.href = '/';
                            }}
                            isStep={true}
                        />
                    </div>
                </div>
            </div>
            <div className="block h-full bg-neutral-300 max-md:hidden">
                <h1 className="tile-marker h-full">
                    Looping Simulation from Blender
                </h1>
            </div>
        </div>
    );
};

export default TwofaForm;
