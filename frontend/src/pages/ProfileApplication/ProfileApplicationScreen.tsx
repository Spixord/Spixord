import React from 'react';
import { Heading } from '@components/Heading';
import { MegaMenu } from '@layouts/MegaMenu';
import { SubHeading } from '@components/SubHeading';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const ProfileApplicationScreen = () => {
    return (
        <div className={'w-full'}>
            <MegaMenu classname={'z-10'} />
            <div className={'mx-16 flex flex-col items-center justify-center'}>
                <Heading
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 100 }}
                    transition={{ duration: 2 }}
                    className={'mt-16'}
                    level={1}
                    variant="page"
                    text={'Join Our Creative Network'}
                />
                <SubHeading
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 100 }}
                    transition={{ delay: 0.5, duration: 1 }}
                    className={'mt-2 text-center text-neutral-500'}
                    variant="muted"
                    text={
                        "Choose Your Path – Whether you're an individual 3D artist or an organization, take the next step in shaping the future of digital art"
                    }
                />
                <div
                    className={
                        'mx-12 mt-8 flex items-center justify-center gap-16'
                    }
                >
                    <Link to={'/apply/artist'}>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 100, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.8 }}
                            className={
                                'rounded-lg border-2 border-neutral-200 from-blue-100 to-transparent to-40% p-8 dark:border-neutral-700'
                            }
                        >
                            <Heading
                                text={'Become a 3D Artist'}
                                level={2}
                                variant="section"
                            />
                            <div className={'flex items-center'}>
                                <SubHeading
                                    className={'mt-4 flex-none'}
                                    variant="muted"
                                    text={
                                        'Showcase your 3D art, connect with like-minded creators, and gain visibility on our platform. Apply now to join a thriving community of artists and unlock exclusive opportunities.'
                                    }
                                />
                            </div>
                        </motion.div>
                    </Link>
                    <Link to={'/apply/org'}>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 100, y: 0 }}
                            transition={{ duration: 0.5, delay: 1.6 }}
                            className={
                                'rounded-lg border-2 border-neutral-200 p-8 dark:border-neutral-700'
                            }
                        >
                            <Heading
                                text={'Register Your Organization'}
                                level={2}
                                variant="section"
                            />
                            <div className={'flex items-center'}>
                                <SubHeading
                                    className={'mt-4 flex-none'}
                                    variant="muted"
                                    text={
                                        'Build your presence, collaborate with talented artists, and manage projects efficiently. Apply now for an organization profile and access tools tailored for studios and businesses in the 3D art industry.'
                                    }
                                />
                            </div>
                        </motion.div>
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ProfileApplicationScreen;
