/// <reference types="vite-plugin-svgr/client" />
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import SignupTab1 from './components/SignupTab1';
import SignupTab2 from './components/SignupTab2';
import SignupTab3 from './components/SignupTab3';
import SignupTab4 from './components/SignupTab4';
import { Button } from '@components/Button';
import { Heading } from '@components/Heading';
import { SubHeading } from '@components/SubHeading';
import { registerUser } from '@graphql/mutations/RegisterMutation';
import Logo from '@assets/svg/logo';
import { useAuthStore } from '@stores/authStore';
import type { RegisterMutation } from '@graphql/mutations/__generated__/RegisterMutation.graphql';
import BackButton from '@components/BackButton';
import space from '@assets/img/Space.png';

interface UserInput {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    gender: string;
    address: string;
    preferredLang: string;
    company: string;
    jobTitle: string;
    industry: string;
    experience: number;
}

const SignupScreen: React.FC = () => {
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [re_password, setRe_password] = useState<string>('');
    const [firstName, setFirstName] = useState<string>('');
    const [lastName, setLastName] = useState<string>('');
    const [date, setDate] = useState<string>('');
    const [gender, setGender] = useState<string>('Man');
    const [address, setAddress] = useState<string>('');
    const [preferred_lang, setPreferred_lang] = useState<string>('English');
    const [company, setCompany] = useState<string>('');
    const [job_title, setJob_title] = useState<string>('');
    const [industry, setIndustry] = useState<string>('');
    const [experience, setExperience] = useState<string>('');

    const [showSignupTab1, setShowSignupTab1] = useState<boolean>(true);
    const [showSignupTab2, setShowSignupTab2] = useState<boolean>(false);
    const [showSignupTab3, setShowSignupTab3] = useState<boolean>(false);
    const [showSignupTab4, setShowSignupTab4] = useState<boolean>(false);

    const [accountCreated, setAccountCreated] = useState<boolean>(false);
    const navigate = useNavigate();

    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    useEffect(() => {
        document.title = 'Create a Spixord ID | Spixord';
    }, []);

    const handleTransition1 = () => {
        setShowSignupTab1(false);
        setShowSignupTab2(true);
    };
    const handleTransition2 = () => {
        setShowSignupTab2(false);
        setShowSignupTab3(true);
    };

    const handleTransition3 = () => {
        setShowSignupTab3(false);
        setShowSignupTab4(true);
    };

    const handlePreviousTransition1 = () => {
        setShowSignupTab3(false);
        setShowSignupTab2(true);
    };

    const handlePreviousTransition2 = () => {
        setShowSignupTab4(false);
        setShowSignupTab3(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const input: UserInput = {
            email,
            password,
            firstName,
            lastName,
            dateOfBirth: date,
            gender,
            address,
            preferredLang: preferred_lang,
            company,
            jobTitle: job_title,
            industry,
            experience: parseInt(experience),
        };

        registerUser(
            input,
            (response: RegisterMutation['response']) => {
                useAuthStore.getState().setAuth(true);
            },
            (error: Error) => {
                console.error('Error registering user:', error);
            }
        );
    };

    useEffect(() => {
        if (isAuthenticated) {
            navigate('/');
        }
    }, [isAuthenticated, navigate]);

    useEffect(() => {
        if (accountCreated) {
            navigate('/login');
        }
    }, [accountCreated, navigate]);

    return (
        <div
            className={
                'parent-container m-auto grid h-screen grid-cols-2 max-md:grid-cols-1'
            }
        >
            <div className={'tile h-full'}>
                <BackButton
                    onClick={() => navigate(-1)}
                    baseclass="absolute top-0 left-0"
                    classname="fill-neutral-900 transition-colors duration-200 hover:fill-neutral-700 dark:fill-neutral-50 dark:hover:fill-neutral-300"
                />
                <form
                    className={
                        'flex h-full flex-col items-center justify-center'
                    }
                >
                    <Logo width={'48px'} classname="mb-4" />
                    {(showSignupTab1 || showSignupTab2) && (
                        <Heading
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5, duration: 0.5 }}
                            text={'Create an Account'}
                            classname={
                                'text-center text-2xl max-md:text-xl dark:text-neutral-200'
                            }
                        />
                    )}
                    {(showSignupTab1 || showSignupTab2) && (
                        <SubHeading
                            classname={'mx-4 text-center text-neutral-400'}
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.8, duration: 0.5 }}
                            text={
                                <>
                                    Create your{' '}
                                    <Link to="" className="text-blue">
                                        Spixord ID
                                    </Link>{' '}
                                    and unlock a world of possibilities.
                                </>
                            }
                        />
                    )}

                    {showSignupTab3 && (
                        <Heading
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5, duration: 0.5 }}
                            text={'Personal Information'}
                            classname={
                                'text-center text-2xl max-md:text-xl dark:text-neutral-200'
                            }
                        />
                    )}
                    {showSignupTab3 && (
                        <SubHeading
                            classname={'mx-4 text-center text-neutral-400'}
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.8, duration: 0.5 }}
                            text={
                                'Help us personalize your experience ' +
                                'and enhance our services by providing some additional personal information'
                            }
                        />
                    )}

                    {showSignupTab4 && (
                        <Heading
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5, duration: 0.5 }}
                            text={'Work Information'}
                            classname={
                                'text-center text-2xl max-md:text-xl dark:text-neutral-200'
                            }
                        />
                    )}
                    {showSignupTab4 && (
                        <SubHeading
                            classname={'mx-4 text-center text-neutral-400'}
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.8, duration: 0.5 }}
                            text={
                                'Help us personalize your experience and enhance our services by providing some additional work information'
                            }
                        />
                    )}

                    <motion.div
                        initial={{ opacity: 0, x: 150 }}
                        animate={
                            showSignupTab1
                                ? { opacity: 1, x: 0 }
                                : { opacity: 0, x: -1000 }
                        }
                        transition={{ duration: 0.5 }}
                    >
                        {showSignupTab1 && (
                            <SignupTab1
                                onContinue={handleTransition1}
                                email={email}
                                setEmail={setEmail}
                            />
                        )}
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 1000 }}
                        animate={
                            showSignupTab2
                                ? { opacity: 1, x: 0 }
                                : { opacity: 0, x: 150 }
                        }
                        transition={{ duration: 0.5 }}
                    >
                        {showSignupTab2 && (
                            <SignupTab2
                                onContinue={handleTransition2}
                                email={email}
                                password={password}
                                setPassword={setPassword}
                                re_password={re_password}
                                setRePassword={setRe_password}
                                firstName={firstName}
                                setFirstName={setFirstName}
                                lastName={lastName}
                                setLastName={setLastName}
                            />
                        )}
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 1000 }}
                        animate={
                            showSignupTab3
                                ? { opacity: 1, x: 0 }
                                : { opacity: 0, x: 150 }
                        }
                        transition={{ duration: 0.5 }}
                    >
                        {showSignupTab3 && (
                            <SignupTab3
                                onPrevious={handlePreviousTransition1}
                                onContinue={handleTransition3}
                                date={date}
                                setDate={setDate}
                                gender={gender}
                                setGender={setGender}
                                address={address}
                                setAddress={setAddress}
                                preferred_lang={preferred_lang}
                                setLanguage={setPreferred_lang}
                            />
                        )}
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 1000 }}
                        animate={
                            showSignupTab4
                                ? { opacity: 1, x: 0 }
                                : { opacity: 0, x: 150 }
                        }
                        transition={{ duration: 0.5 }}
                    >
                        {showSignupTab4 && (
                            <>
                                <SignupTab4
                                    onPrevious={handlePreviousTransition2}
                                    company={company}
                                    setCompany={setCompany}
                                    job_title={job_title}
                                    setJobTitle={setJob_title}
                                    industry={industry}
                                    setIndustry={setIndustry}
                                    experience={experience}
                                    setExperience={setExperience}
                                />
                                <Button
                                    classname={'w-full'}
                                    text="Create my Account"
                                    onClick={handleSubmit}
                                />
                            </>
                        )}
                    </motion.div>
                </form>
            </div>

            <div className="block h-full bg-neutral-300 max-md:hidden">
                <img
                    className="h-full w-full object-cover"
                    src={space}
                    alt=""
                />
            </div>
        </div>
    );
};

export default SignupScreen;
