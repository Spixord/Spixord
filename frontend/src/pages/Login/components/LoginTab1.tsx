import React, { useState } from 'react';
import { validateEmail } from '@features/authentication/Validations';
import { Button } from '@components/Button';
import InputField from '@components/InputField';
import { socialButtons } from '@components/SocialButton';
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

    const handleContinue1Click = (e: React.MouseEvent<HTMLButtonElement>) => {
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
        <div className="flex flex-col items-center justify-center gap-4">
            <div className="grid h-14 w-full grid-cols-2 gap-2 rounded-lg border border-border bg-surface-muted p-1">
                <button
                    type="button"
                    className="rounded-md bg-surface font-semibold text-foreground shadow-sm ring-1 ring-border transition-colors"
                >
                    Sign in
                </button>

                <button
                    type="button"
                    className="rounded-md font-semibold text-muted-foreground transition-colors duration-200 outline-none hover:bg-surface hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={handleSignupClick}
                >
                    Sign up
                </button>
            </div>

            <div className="flex w-full flex-col items-center gap-2">
                {socialButtons.map((button, index) => (
                    <button
                        key={index}
                        type="button"
                        className={button.className}
                    >
                        <div className="flex items-center justify-center gap-2">
                            <span>{button.icon}</span>
                            <span>{button.text}</span>
                        </div>
                    </button>
                ))}

                <div className="mt-2 flex w-full items-center gap-2 text-muted-foreground">
                    <hr className="flex-1 border-border" />
                    <span className="text-sm">or</span>
                    <hr className="flex-1 border-border" />
                </div>
            </div>

            <div className="relative w-full">
                <InputField
                    label="Email"
                    type="email"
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
            <div className="w-full">
                <Button
                    className="w-full"
                    text="Continue"
                    onClick={handleContinue1Click}
                    type="button"
                />
            </div>
        </div>
    );
};
