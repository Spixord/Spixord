import React, { useState } from 'react';
import { validateEmail } from '../../../features/authentication/Validations';
import { Button } from '../../../components/Button';
import InputField from '../../../components/InputField';
import { socialButtons } from '../../../components/SocialButton';
import { useNavigate } from 'react-router-dom';

interface LoginTab1Props {
    onContinue: () => void;
    email: string;
    setEmail: (email: string) => void;
}

export const LoginTab1: React.FC<LoginTab1Props> = ({
    onContinue,
    email,
    setEmail,
}) => {
    const [emailError, setEmailError] = useState<string>('');
    const navigate = useNavigate();

    const handleContinue1Click = (e: React.FormEvent) => {
        e.preventDefault();
        const val = validateEmail(email);

        setEmailError(val);

        if (val === '') {
            onContinue();
        }
    };

    const handleSignupClick = (e: React.MouseEvent) => {
        e.preventDefault();
        navigate('/signup');
    };

    return (
        <div>
            <div className="align-center relative mb-[32px] grid h-14 w-[24vw] grid-cols-2 gap-2 rounded-md bg-neutral-200 p-1 max-md:w-[60vw] dark:bg-neutral-800">
                <button className="shadow-inner-2xl rounded-lg bg-white font-bold outline-hidden dark:bg-neutral-700 dark:text-neutral-200">
                    Sign in
                </button>
                <button
                    className="hover:shadow-inner-2xl rounded-lg font-bold text-neutral-500 outline-hidden transition-all duration-250 ease-in-out hover:text-black"
                    onClick={handleSignupClick}
                >
                    Sign up
                </button>
            </div>

            <div className="flex flex-col items-center justify-items-center gap-4">
                {socialButtons.map((button, index) => (
                    <button key={index} className={button.className}>
                        <div className="flex items-center justify-center">
                            <span>{button.icon}</span>{' '}
                            <span>{button.text}</span>
                        </div>
                    </button>
                ))}

                {/* section of ---- or ---- */}
                <div className="mt-4 flex items-center justify-items-center gap-4 dark:text-neutral-100">
                    <hr className="h-2 w-[10vw] border-neutral-300 dark:border-neutral-600" />
                    <span>or</span>
                    <hr className="h-2 w-[10vw] border-neutral-300 dark:border-neutral-600" />
                </div>
            </div>

            <div className="relative w-[24vw] items-center justify-center max-md:w-[60vw]">
                <InputField
                    label="Email"
                    type="text"
                    placeholder="Enter your email"
                    id={'email'}
                    value={email}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                        const newEmail = event.target.value;
                        setEmail(newEmail);
                        const val = validateEmail(newEmail);
                        setEmailError(val);
                    }}
                    error={emailError}
                />
            </div>
            <br />
            <div className="w-[24vw] max-md:w-[60vw]">
                <Button
                    classname="w-[24vw] max-md:w-[60vw]"
                    text="Continue"
                    onClick={handleContinue1Click}
                    type="button"
                />
            </div>
        </div>
    );
};
