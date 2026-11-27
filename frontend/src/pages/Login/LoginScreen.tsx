import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Location, useLocation, useNavigate } from 'react-router-dom';
import { Heading } from '@components/Heading';
import { SubHeading } from '@components/SubHeading';
import { LoginTab1 } from './components/LoginTab1';
import { LoginTab2 } from './components/LoginTab2';
import { Button } from '@components/Button';
import { loginUser } from '@graphql/mutations/LoginMutation';
import LogoIcon from '@assets/svg/logo-icon';
import { useAuthStore } from '@stores/authStore';
import { LoginMutation$data } from '@graphql/mutations/__generated__/LoginMutation.graphql';
import { validateEmail } from '@features/applications/Validations';
import BackButton from '@components/BackButton';
import space from '@assets/img/Space.png';

interface LocationState {
    from?: Location;
    returnTo?: string;
}

const LoginScreen: React.FC = () => {
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [serverError, setServerError] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const navigate = useNavigate();
    const location = useLocation();

    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const setAuth = useAuthStore((state) => state.setAuth);

    const getRedirectPath = () => {
        const state = location.state as LocationState;
        if (state?.returnTo) {
            return state.returnTo;
        }
        if (state?.from?.pathname) {
            return state.from.pathname;
        }
        if (
            document.referrer &&
            document.referrer.startsWith(window.location.origin)
        ) {
            const referrerPath = new URL(document.referrer).pathname;
            if (!referrerPath.includes('/login')) {
                return referrerPath;
            }
        }
        return '/store';
    };

    const [showLoginTab1, setShowLoginTab1] = useState<boolean>(true);
    const [showLoginTab2, setShowLoginTab2] = useState<boolean>(false);

    useEffect(() => {
        document.title = 'Access your Spixord ID | Spixord';

        // Redirect if already authenticated
        if (isAuthenticated) {
            const redirectPath = getRedirectPath();
            navigate(redirectPath, { replace: true });
        }
    }, [isAuthenticated, navigate]);

    const handleTransition1 = () => {
        setShowLoginTab1(false);
        setShowLoginTab2(true);
    };

    const handleLoginSuccess = (tokenAuth: any) => {
        setServerError('');

        setAuth(true, tokenAuth.user);

        const redirectPath = getRedirectPath();
        navigate(redirectPath, {
            replace: true,
            state: { message: 'Successfully logged in!' },
        });
    };

    const handleLoginError = (error: Error) => {
        console.error('Login failed:', error);
        setServerError(
            error.message || 'An unexpected error occurred during login.'
        );
        setIsLoading(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (showLoginTab1) {
            const val = validateEmail(email);
            if (val === '') {
                handleTransition1();
            }
            return;
        }

        if (!email || !password) {
            setServerError('Please fill in all required fields.');
            return;
        }

        setIsLoading(true);
        setServerError('');

        try {
            const response: LoginMutation$data = await new Promise(
                (resolve, reject) => {
                    loginUser(
                        { email, password },
                        (response) => resolve(response),
                        (error) => reject(error)
                    );
                }
            );

            const tokenAuth = response.tokenAuth;

            if (tokenAuth?.token && tokenAuth?.user) {
                handleLoginSuccess(tokenAuth);
            } else {
                throw new Error('Invalid response from server');
            }
        } catch (error) {
            handleLoginError(error as Error);
        }
    };

    return (
        <div className="m-auto grid h-full grid-cols-2 dark:bg-neutral-900 max-md:grid-cols-1">
            <div className="tile h-full">
                <BackButton
                    onClick={() => navigate(-1)}
                    baseclass="absolute top-0 left-0"
                    classname="fill-neutral-900 transition-colors duration-200 hover:fill-neutral-700 dark:fill-neutral-50 dark:hover:fill-neutral-300"
                />
                <form
                    className="flex h-screen flex-col items-center justify-center"
                    onSubmit={handleSubmit}
                >
                    <LogoIcon width={'104px'} />
                    <Heading
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                        text="Welcome Back"
                        className="text-center"
                        level={2}
                        variant="section"
                    />
                    <SubHeading
                        className="mb-8 text-center"
                        variant="muted"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.5 }}
                        text="Reconnect with your Spixord ID for seamless access."
                    />

                    {serverError && (
                        <div className="mt-4 text-sm text-red-500">
                            {serverError}
                        </div>
                    )}

                    <motion.div
                        initial={{ opacity: 0, x: 150 }}
                        animate={
                            showLoginTab1
                                ? { opacity: 1, x: 0 }
                                : { opacity: 0, x: -1000 }
                        }
                        transition={{ duration: 0.5 }}
                    >
                        {showLoginTab1 && (
                            <LoginTab1
                                onContinue={handleTransition1}
                                email={email}
                                setEmail={setEmail}
                            />
                        )}
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, x: 1000 }}
                        animate={
                            showLoginTab2
                                ? { opacity: 1, x: 0 }
                                : { opacity: 0, x: 150 }
                        }
                        transition={{ duration: 0.5 }}
                    >
                        {showLoginTab2 && (
                            <>
                                <LoginTab2
                                    password={password}
                                    setPassword={setPassword}
                                />
                                <Button
                                    classname="mt-6 w-full"
                                    text={isLoading ? 'Logging in...' : 'Login'}
                                    onClick={handleSubmit}
                                    disabled={isLoading}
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

export default LoginScreen;
