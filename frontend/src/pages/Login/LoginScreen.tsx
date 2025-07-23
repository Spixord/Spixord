import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Location, useLocation, useNavigate } from 'react-router-dom';
import { Heading } from '@components/Heading';
import { SubHeading } from '@components/SubHeading';
import { LoginTab1 } from './components/LoginTab1';
import { LoginTab2 } from './components/LoginTab2';
import { Button } from '@components/Button';
import { loginUser } from '@graphql/mutations/LoginMutation';
import Logo from '@assets/svg/logo';
import { useAuthStore } from '@stores/authStore';
import { LoginMutation$data } from '@graphql/mutations/__generated__/LoginMutation.graphql';
import { validateEmail } from '@features/applications/Validations';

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
        document.title = 'Access your Schwarz ID | Schwarz';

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

    const handleBackClick = () => {
        // If we're on the second tab (password), go back to first tab (email)
        if (showLoginTab2) {
            setShowLoginTab2(false);
            setShowLoginTab1(true);
            setPassword(''); // Clear password when going back
            setServerError(''); // Clear any server errors
            return;
        }

        // If we're on the first tab, navigate to previous page
        if (showLoginTab1) {
            // Check if there's a previous page in the browser history
            if (window.history.length > 1) {
                navigate(-1); // Go back to previous page in history
            } else {
                // If no history, check for referrer or fallback to default route
                const state = location.state as LocationState;

                if (state?.from?.pathname) {
                    navigate(state.from.pathname, { replace: true });
                } else if (state?.returnTo) {
                    navigate(state.returnTo, { replace: true });
                } else if (
                    document.referrer &&
                    document.referrer.startsWith(window.location.origin)
                ) {
                    const referrerPath = new URL(document.referrer).pathname;
                    if (!referrerPath.includes('/login')) {
                        navigate(referrerPath, { replace: true });
                    } else {
                        navigate('/store', { replace: true }); // Default fallback
                    }
                } else {
                    navigate('/store', { replace: true }); // Default fallback
                }
            }
        }
    };

    return (
        <div className="m-auto grid h-screen grid-cols-2 max-md:grid-cols-1 dark:bg-neutral-900">
            <div className="tile h-full">
                <svg
                    className="absolute top-0 left-0 h-12 w-12 cursor-pointer fill-neutral-900 transition-colors duration-200 hover:fill-neutral-700 dark:fill-neutral-50 dark:hover:fill-neutral-300"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 -960 960 960"
                    onClick={handleBackClick}
                    role="button"
                    aria-label="Go back"
                >
                    <path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" />
                </svg>
                <form
                    className="flex h-full flex-col items-center justify-center"
                    onSubmit={handleSubmit}
                >
                    <Logo width={'48px'} classname="mb-4" />
                    <Heading
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                        text="Welcome Back"
                        classname="text-center text-2xl max-md:text-xl dark:text-neutral-200"
                    />
                    <SubHeading
                        classname="text-center text-neutral-400 dark:text-neutral-500"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.5 }}
                        text="Reconnect with your Schwarz ID for seamless access."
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
                <h1 className="tile-marker h-full">
                    Looping Simulation from Blender
                </h1>
            </div>
        </div>
    );
};

export default LoginScreen;
