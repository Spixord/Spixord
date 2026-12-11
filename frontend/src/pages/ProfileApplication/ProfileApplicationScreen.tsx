import React from 'react';
import { Heading } from '@components/Heading';
import { MegaMenu } from '@layouts/MegaMenu';
import { SubHeading } from '@components/SubHeading';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

const ProfileApplicationScreen = () => {
    return (
        <div className={'w-full'}>
            <MegaMenu />
            <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-center px-6 py-16 sm:px-8 lg:px-12">
                <Heading
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 2 }}
                    className="text-center"
                    level={1}
                    variant="page"
                    text={'Join Our Creative Network'}
                />
                <SubHeading
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5, duration: 1 }}
                    className="mt-3 max-w-2xl text-center"
                    variant="muted"
                    text={
                        "Choose Your Path – Whether you're an individual 3D artist or an organization, take the next step in shaping the future of digital art"
                    }
                />
                <div className="mt-12 grid w-full grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
                    <Link
                        to={'/apply/artist'}
                        className="block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.8 }}
                            className="group h-full rounded-xl border border-border bg-card p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <Heading
                                text={'Become a 3D Artist'}
                                level={2}
                                variant="section"
                            />
                            <div className={'flex items-center'}>
                                <SubHeading
                                    className="mt-4"
                                    variant="muted"
                                    text={
                                        'Showcase your 3D art, connect with like-minded creators, and gain visibility on our platform. Apply now to join a thriving community of artists and unlock exclusive opportunities.'
                                    }
                                />
                            </div>
                        </motion.div>
                    </Link>
                    <Link
                        to={'/apply/org'}
                        className="block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 1.6 }}
                            className="group h-full rounded-xl border border-border bg-card p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <Heading
                                text={'Register Your Organization'}
                                level={2}
                                variant="section"
                            />
                            <div className={'flex items-center'}>
                                <SubHeading
                                    className="mt-4"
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
