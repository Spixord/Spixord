import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import SignupTab1 from './components/SignupTab1';
import SignupTab2 from './components/SignupTab2';
import SignupTab3 from './components/SignupTab3';
import SignupTab4 from './components/SignupTab4';
import { Button } from '@components/Button';
import { Heading } from '@components/Heading';
import { SubHeading } from '@components/SubHeading';
import { registerUser } from '@graphql/mutations/RegisterMutation';
import LogoIcon from '@assets/svg/logo-icon';
import { useAuthStore } from '@stores/authStore';
import type { RegisterMutation } from '@graphql/mutations/__generated__/RegisterMutation.graphql';
import BackButton from '@components/BackButton';
import space from '@assets/img/Space.png';

interface UserInput {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    dateOfBirth?: string;
    gender?: string;
    address?: string;
    preferredLang?: string;
    company?: string;
    jobTitle?: string;
    industry?: string;
    experience?: number;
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
    const [serverErrors, setServerErrors] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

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

        // Enter on an earlier step must not submit the whole form.
        if (!showSignupTab4 || isSubmitting) return;

        const exp = parseInt(experience, 10);
        const input: UserInput = {
            email,
            password,
            firstName,
            lastName,
            dateOfBirth: date || undefined,
            gender: gender || undefined,
            address: address || undefined,
            preferredLang: preferred_lang || undefined,
            company: company || undefined,
            jobTitle: job_title || undefined,
            industry: industry || undefined,
            experience: Number.isNaN(exp) ? undefined : exp,
        };

        setIsSubmitting(true);
        setServerErrors([]);

        registerUser(
            input,
            (response: RegisterMutation['response']) => {
                setIsSubmitting(false);
                const result = response.createUser;
                if (result?.success) {
                    // Registration does not log the user in; send them to login.
                    setAccountCreated(true);
                } else {
                    setServerErrors(
                        (result?.errors?.filter(Boolean) as string[]) ?? [
                            'Registration failed. Please try again.',
                        ]
                    );
                }
            },
            (error: Error) => {
                setIsSubmitting(false);
                setServerErrors([
                    error.message || 'Network error. Please try again.',
                ]);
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
            navigate('/login', {
                replace: true,
                state: { message: 'Account created. Please log in.' },
            });
        }
    }, [accountCreated, navigate]);

    return (
        <div className="m-auto grid min-h-screen grid-cols-2 bg-background text-foreground max-md:grid-cols-1">
            <div className="relative flex min-h-screen items-center justify-center bg-background px-6 py-8">
                <BackButton
                    onClick={() => navigate(-1)}
                    baseClass="absolute top-0 left-0"
                />
                <form
                    className="flex w-full max-w-md flex-col items-center justify-center gap-4"
                    onSubmit={handleSubmit}
                >
                    <LogoIcon width={'104px'} />
                    {(showSignupTab1 || showSignupTab2) && (
                        <Heading
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5, duration: 0.5 }}
                            text="Create an Account"
                            className="text-center"
                            level={1}
                            variant="section"
                        />
                    )}
                    {(showSignupTab1 || showSignupTab2) && (
                        <SubHeading
                            className="text-center"
                            variant="muted"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.8, duration: 0.5 }}
                            text="Create your Spixord ID and unlock a world of possibilities."
                        />
                    )}

                    {showSignupTab3 && (
                        <Heading
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.5, duration: 0.5 }}
                            text="Personal Information"
                            className="text-center"
                            level={1}
                            variant="section"
                        />
                    )}
                    {showSignupTab3 && (
                        <SubHeading
                            className="text-center"
                            variant="muted"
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
                            text="Work Information"
                            className="text-center"
                            level={1}
                            variant="section"
                        />
                    )}
                    {showSignupTab4 && (
                        <SubHeading
                            className="text-center"
                            variant="muted"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.8, duration: 0.5 }}
                            text={
                                'Help us personalize your experience and enhance our services by providing some additional work information'
                            }
                        />
                    )}

                    {serverErrors.length > 0 && (
                        <ul className="mt-4 list-none text-center text-sm text-danger">
                            {serverErrors.map((msg) => (
                                <li key={msg}>{msg}</li>
                            ))}
                        </ul>
                    )}

                    <motion.div
                        initial={{ opacity: 0, x: 150 }}
                        className="w-2/3"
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
                        className="w-2/3"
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
                        className="w-3/4"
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
                        className="w-3/4"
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
                                    className={'mt-2 w-full'}
                                    text={
                                        isSubmitting
                                            ? 'Creating account...'
                                            : 'Create my Account'
                                    }
                                    onClick={handleSubmit}
                                    disabled={isSubmitting}
                                />
                            </>
                        )}
                    </motion.div>
                </form>
            </div>

            <div className="hidden min-h-screen bg-surface-muted md:block">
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
