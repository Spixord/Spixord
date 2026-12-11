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
import BackButton from '@components/BackButton';
import space from '@assets/img/Space.png';
import { validateEmail } from '@features/authentication/Validations';

type LoginPayload = NonNullable<LoginMutation$data['login']>;
type LoginUser = NonNullable<LoginPayload['user']>;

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

    const getReturnTo = (): string | null => {
        const value = new URLSearchParams(location.search).get('returnTo');
        // same-origin absolute paths only
        return value && value.startsWith('/') && !value.startsWith('//')
            ? value
            : null;
    };

    const goTo = (path: string, state?: object) => {
        if (path.startsWith('/editor')) {
            window.location.assign(path); // served by nginx, not by the React router
        } else {
            navigate(path, { replace: true, state });
        }
    };

    const getRedirectPath = () => {
        const state = location.state as LocationState;
        const returnTo = getReturnTo();
        if (returnTo) {
            return returnTo;
        }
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
            goTo(redirectPath);
        }
    }, [isAuthenticated, navigate]);

    const handleTransition1 = () => {
        setShowLoginTab1(false);
        setShowLoginTab2(true);
    };

    const handleLoginSuccess = (user: LoginUser) => {
        setServerError('');

        setAuth(true, user);

        setIsLoading(false);

        const redirectPath = getRedirectPath();

        goTo(redirectPath, { message: 'Successfully logged in!' });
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

            const login = response.login;

            if (login?.success && login.user) {
                handleLoginSuccess(login.user);
            } else {
                // Backend returns user-facing messages (invalid credentials, lockout, ...)
                throw new Error(
                    login?.errors?.[0] ?? 'Login failed. Please try again.'
                );
            }
        } catch (error) {
            handleLoginError(error as Error);
        }
    };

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
                        className="text-center"
                        variant="muted"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.5 }}
                        text="Reconnect with your Spixord ID for seamless access."
                    />

                    {serverError && (
                        <div
                            role="alert"
                            className="w-full rounded-md border border-danger bg-surface-muted px-4 py-3 text-sm text-danger"
                        >
                            {serverError}
                        </div>
                    )}

                    <motion.div
                        initial={{ opacity: 0, x: 150 }}
                        className="w-2/3"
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
                        className="w-2/3"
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
                                    className="mt-6 w-full"
                                    text={isLoading ? 'Logging in...' : 'Login'}
                                    onClick={handleSubmit}
                                    disabled={isLoading}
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

export default LoginScreen;
