import React, { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import LogoWordmark from '@assets/svg/logo-wordmark';
import { validateEmail } from '@features/authentication/Validations';
import InputField from '@components/InputField';
import { useSnackbar } from 'notistack';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
import CodeField from '@components/CodeField';
import { Button } from '@components/Button';
import Modal from '@components/Modal';
import { joinWaitlist } from '@graphql/mutations/JoinWaitlistMutation';
import { JoinWaitlistMutation$data } from '@graphql/mutations/__generated__/JoinWaitlistMutation.graphql';
import { verifyWaitlistEmail } from '@graphql/mutations/VerifyWaitlistEmailMutation';
import { VerifyWaitlistEmailMutation$data } from '@graphql/mutations/__generated__/VerifyWaitlistEmailMutation.graphql';
import { useLazyLoadQuery } from 'react-relay';
import { WaitlistCountQuery } from '@graphql/queries/WaitlistCountQuery';
import type { WaitlistCountQuery as WaitlistCountQueryType } from '@graphql/queries/__generated__/WaitlistCountQuery.graphql';

const HeroSection = () => {
    const [email, setEmail] = useState<string>('');
    const [emailError, setEmailError] = useState<string>('');
    const animationRef = useRef<gsap.core.Tween | null>(null);
    const [isModalOpen, setModalOpen] = useState(false);
    const [resendCooldown, setResendCooldown] = useState<number>(0);
    const { enqueueSnackbar } = useSnackbar();
    const [code, setCode] = useState<string>('');
    const [refetchKey, setRefetchKey] = useState(0);
    const [waitlistCount, setWaitlistCount] = useState<number>(0);
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const waitlistData = useLazyLoadQuery<WaitlistCountQueryType>(
        WaitlistCountQuery,
        {},
        { fetchPolicy: 'store-or-network', fetchKey: refetchKey }
    );

    // Initialize WebSocket connection for real-time updates
    useEffect(() => {
        // Set initial count from query
        const initialCount = waitlistData?.waitlistCount || 0;
        setWaitlistCount(initialCount);

        // Construct WebSocket URL
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const apiUrl = import.meta.env.PUBLIC_API_URL.replace(
            /^https?:\/\//,
            ''
        );
        const wsUrl = `${protocol}//${apiUrl}/ws/waitlist/`;

        const connectWebSocket = () => {
            try {
                wsRef.current = new WebSocket(wsUrl);

                wsRef.current.onopen = () => {
                    console.log('WebSocket connected to waitlist updates');
                    // Clear any pending reconnection timeout
                    if (reconnectTimeoutRef.current) {
                        clearTimeout(reconnectTimeoutRef.current);
                        reconnectTimeoutRef.current = null;
                    }
                };

                wsRef.current.onmessage = async (event) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (data.type === 'waitlist_count_update') {
                            await Promise.resolve().then(() => {
                                setWaitlistCount(data.count);
                            });
                        }
                    } catch (error) {
                        console.error(
                            'Failed to parse WebSocket message:',
                            error
                        );
                    }
                };

                wsRef.current.onerror = (error) => {
                    console.error('WebSocket error:', error);
                };

                wsRef.current.onclose = () => {
                    console.log(
                        'WebSocket disconnected, attempting to reconnect...'
                    );
                    // Attempt to reconnect after 3 seconds
                    reconnectTimeoutRef.current = setTimeout(() => {
                        connectWebSocket();
                    }, 3000);
                };
            } catch (error) {
                console.error('Failed to connect WebSocket:', error);
            }
        };

        connectWebSocket();

        return () => {
            if (wsRef.current) {
                wsRef.current.close();
            }
            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
        };
    }, [waitlistData]);

    useEffect(() => {
        if (resendCooldown > 0) {
            setEmailError(`Wait until cooldown resets ${resendCooldown}s`);
        } else if (email) {
            const val = validateEmail(email);
            setEmailError(val);
        }
    }, [resendCooldown]);

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (resendCooldown > 0) {
            timer = setTimeout(
                () => setResendCooldown(resendCooldown - 1),
                1000
            );
        }
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    const handleSendVerificationEmail = () => {
        if (resendCooldown > 0) return;

        joinWaitlist(
            { email },
            (response: JoinWaitlistMutation$data) => {
                const waitlistResponse = response?.joinWaitlist;

                if (waitlistResponse && waitlistResponse.success) {
                    enqueueSnackbar('Verification code sent!', {
                        variant: 'success',
                    });
                    setResendCooldown(50);
                } else {
                    enqueueSnackbar(
                        waitlistResponse?.errors?.join(', ') ||
                            'An error occurred',
                        { variant: 'error' }
                    );
                }
            },
            (error) => {
                console.error('Error sending verification email:', error);
                enqueueSnackbar('Failed to send verification code', {
                    variant: 'error',
                });
            }
        );
    };

    const handleVerifyEmail = () => {
        verifyWaitlistEmail(
            { email, code },
            (response: VerifyWaitlistEmailMutation$data) => {
                const verificationResponse = response?.verifyWaitlistEmail;

                if (verificationResponse && verificationResponse.success) {
                    enqueueSnackbar('Successfully joined the waitlist!', {
                        variant: 'success',
                    });
                    setRefetchKey((prev) => prev + 1);
                    setModalOpen(false);
                    setEmail('');
                    setEmailError('');
                    setCode('');
                    setResendCooldown(0);
                } else {
                    enqueueSnackbar(
                        verificationResponse?.errors?.join(', ') ||
                            'An error occurred',
                        { variant: 'error' }
                    );
                }
            },
            (error: unknown) => {
                console.error('Error verifying email:', error);
                enqueueSnackbar('Failed to verify email', {
                    variant: 'error',
                });
            }
        );
    };

    useEffect(() => {
        if (animationRef.current) animationRef.current.kill();
        const element = document.querySelector('.rotating-gradient');
        if (element) {
            animationRef.current = gsap.to(element, {
                rotation: '+=360',
                transformOrigin: '50% 50%',
                ease: 'none',
                duration: 20,
                repeat: -1,
            });
        }
        return () => {
            if (animationRef.current) animationRef.current.kill();
        };
    }, []);

    return (
        <div className="relative flex h-screen w-full overflow-hidden bg-black">
            {/* Gradient background */}
            <div className="rotating-gradient absolute bottom-[-50vw] left-1/2 h-[125vw] w-[125vw] -translate-x-1/2 rounded-full bg-[linear-gradient(to_top_right,transparent,transparent,#426ff5,#42b6f5,#425af5,#ad42f5,#f2e3aa,#ad0540,transparent,transparent)] opacity-65 sm:bottom-[-85vw] md:bottom-[-90vw] lg:bottom-[-100vw]" />

            {/* Foreground */}
            <div className="z-10 flex h-full w-full flex-col justify-between px-4 py-6 backdrop-blur-3xl sm:px-8 lg:px-20 lg:py-10">
                {/* Header */}
                <div className="relative grid grid-cols-2 items-center gap-4 text-neutral-50 lg:grid-cols-3">
                    <div className="flex items-center gap-2 justify-self-start p-2 sm:gap-3 sm:p-3">
                        <LogoWordmark width={'20px'} classname="sm:w-6" />
                        <span className="bg-gradient-to-r from-blue-300 via-purple-500 to-pink-500 bg-clip-text text-xs font-bold tracking-widest text-transparent sm:text-lg md:text-xl lg:text-2xl">
                            SPIXORD
                        </span>
                    </div>
                </div>

                {/* Hero text */}
                <div className="relative flex w-full flex-col items-center justify-center px-2 text-center">
                    <div className="flex w-full max-w-3xl flex-col items-center gap-y-3 sm:gap-y-4 lg:gap-y-6">
                        <span className="text-2xl leading-tight font-thin text-neutral-50 sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl">
                            Hey creator 👋 your 3D workflow&#39;s about to
                            change.
                        </span>
                        <span className="md:text-md text-sm leading-relaxed text-neutral-50/70 sm:text-base">
                            We&#39;re 3D creators too 😊. We know the pain of
                            clunky tools, endless revisions, lost files, version
                            chaos, and broken exports between software. Teams
                            still send ZIPs around because there&#39;s no merge
                            or sync system built for 3D 🤯. Spixord is our
                            answer, an ecosystem with an industry-standard web
                            editor, an integrated 3D asset marketplace, cloud
                            rendering, version control, and collaboration tools
                            built for modern creators 💪. Join us for early
                            access and other perks 🤩.
                        </span>
                    </div>

                    {/* Waitlist form */}
                    <div className="mt-6 flex w-full max-w-md flex-col items-center justify-center gap-3 sm:flex-row sm:gap-2">
                        <InputField
                            label=""
                            type="email"
                            placeholder="Enter your email"
                            id={'email'}
                            value={email}
                            onChange={(
                                event: React.ChangeEvent<HTMLInputElement>
                            ) => {
                                const newEmail = event.target.value;
                                setEmail(newEmail);
                                const val = validateEmail(newEmail);
                                setEmailError(val);
                            }}
                            onBlur={(
                                event: React.ChangeEvent<HTMLInputElement>
                            ) => {
                                const newEmail = event.target.value;
                                if (!newEmail) {
                                    setEmailError('');
                                    setEmail('');
                                }
                            }}
                            error={emailError}
                            classname="w-full text-neutral-50"
                        />
                        <button
                            onClick={() => {
                                setModalOpen(true);
                                handleSendVerificationEmail();
                            }}
                            disabled={
                                email.length === 0 || emailError.length > 0
                            }
                            className="focuse:bg-neutral-50 w-full cursor-pointer rounded-lg bg-neutral-50 px-4 py-2.5 font-medium text-nowrap text-black disabled:bg-neutral-50/50 disabled:text-black/50 sm:w-auto"
                        >
                            Get Notified
                        </button>
                    </div>
                </div>

                {/* Bottom section - Real-time count display */}
                <div className="mt-6 flex w-full flex-wrap items-center justify-center space-x-2 text-xs sm:text-sm md:text-base">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="1.5"
                        stroke="currentColor"
                        className="size-5 stroke-neutral-50"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z"
                        />
                    </svg>
                    <span className="font-semibold text-neutral-50">
                        {waitlistCount.toLocaleString()}
                    </span>
                    <span className="text-neutral-50/70">
                        Users have already joined
                    </span>
                </div>
            </div>

            {/* Verification Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setModalOpen(false)}
                size="md"
                backgroundClass={
                    'bg-linear-to-b from-neutral-200 to-neutral-50 dark:from-neutral-900 dark:to-neutral-800'
                }
            >
                <div className={'p-4'}>
                    <Heading
                        text={'Verify your email'}
                        classname={'text-center text-2xl dark:text-neutral-100'}
                    />
                    <Text
                        classname={'mt-2 text-center text-sm text-neutral-500'}
                    >
                        Enter the code sent to {email}
                    </Text>
                    <CodeField classname={'font-bold'} onOtpChange={setCode} />
                    <div className={'flex justify-end'}>
                        <Button
                            text="Verify"
                            onClick={handleVerifyEmail}
                            classname={'w-full bg-blue-500 text-white'}
                        />
                    </div>
                    <Text classname={'mt-2 flex justify-center gap-1 text-sm'}>
                        <span className={'text-neutral-500'}>
                            Didn&#39;t receive the code?
                        </span>
                        <button
                            className={'font-bold text-blue-500'}
                            onClick={handleSendVerificationEmail}
                            disabled={resendCooldown > 0}
                        >
                            {resendCooldown > 0
                                ? `Resend in ${resendCooldown}s`
                                : 'Resend Code'}
                        </button>
                    </Text>
                </div>
            </Modal>
        </div>
    );
};

export const WaitList = () => (
    <div className="min-h-screen">
        <HeroSection />
    </div>
);
