import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ReactComponent as LogoIcon } from '../../assets/img/Schwarz-logo.svg';
import { useNavigate, useLocation } from 'react-router-dom';
import { Heading } from '../../components/Heading';
import { SubHeading } from '../../components/SubHeading';
import { LoginTab1 } from './components/LoginTab1';
import { LoginTab2 } from './components/LoginTab2';
import { Button } from '../../components/Button';
import { loginUser } from '../../graphql/mutations/LoginMutation';
import { useAuthStatus } from '../../contexts/AuthContext';

const LoginScreen: React.FC = () => {
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [serverError, setServerError] = useState<string>('');
    const navigate = useNavigate();
    const location = useLocation();
    const from =
        (location.state as { from?: { pathname: string } })?.from?.pathname ||
        '/';

    const [showLoginTab1, setShowLoginTab1] = useState<boolean>(true);
    const [showLoginTab2, setShowLoginTab2] = useState<boolean>(false);

    const isAuthenticated = useAuthStatus();

    useEffect(() => {
        document.title = 'Access your Schwarz ID | Schwarz';
    }, []);

    const handleTransition1 = () => {
        setShowLoginTab1(false);
        setShowLoginTab2(true);
    };

    const handleLoginSuccess = (authData: {
        token: string;
        user: {
            email: string;
            firstName: string;
            lastName: string;
            id: string;
        };
    }) => {
        localStorage.setItem('token', authData.token);
    };

    const handleLoginError = (error: any) => {
        console.error('Login failed:', error);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        loginUser(
            { email, password },
            (response) => {
                const tokenAuth = response.tokenAuth;
                if (tokenAuth?.token && tokenAuth?.user) {
                    handleLoginSuccess({
                        token: tokenAuth.token,
                        user: {
                            email: tokenAuth.user.email,
                            firstName: tokenAuth.user.firstName || '',
                            lastName: tokenAuth.user.lastName || '',
                            id: tokenAuth.user.id,
                        },
                    });
                } else {
                    setServerError(
                        'An unexpected error occurred. Please try again.'
                    );
                }
            },
            (error) => {
                setServerError(
                    error?.message || 'Failed to log in. Please try again.'
                );
                handleLoginError(error);
            }
        );
    };

    useEffect(() => {
        if (isAuthenticated) {
            navigate(from, { replace: true });
        }
    }, [isAuthenticated, navigate, from]);

    return (
        <div className="dark:bg-neutral-900 m-auto grid grid-cols-2 max-md:grid-cols-1 h-screen">
            <div className="tile h-full">
                <form className="flex flex-col items-center justify-center h-full">
                    <LogoIcon className="mb-4" />
                    <Heading
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5, duration: 0.5 }}
                        text="Welcome Back"
                        classname="text-2xl max-md:text-xl text-center dark:text-neutral-200"
                    />
                    <SubHeading
                        classname="text-neutral-400 text-center dark:text-neutral-500"
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8, duration: 0.5 }}
                        text="Reconnect with your Schwarz ID for seamless access."
                    />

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
                                    classname="w-full mt-6"
                                    text="Login"
                                    onClick={handleSubmit}
                                />
                            </>
                        )}
                    </motion.div>
                </form>
            </div>

            <div className="bg-neutral-300 h-full block max-md:hidden">
                <h1 className="tile-marker h-full">
                    Looping Simulation from Blender
                </h1>
            </div>
        </div>
    );
};

export default LoginScreen;
