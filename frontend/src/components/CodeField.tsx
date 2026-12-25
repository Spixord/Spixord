import React, { useEffect, useRef, useState } from 'react';

const OTP_LENGTH = 6;

interface CodeFieldProps {
    className?: string;
    onOtpChange: (otp: string) => void;
    autoFocus?: boolean;
    disabled?: boolean;
    invalid?: boolean;
    label?: string;
}

const CodeField: React.FC<CodeFieldProps> = ({
    className = '',
    onOtpChange,
    autoFocus = true,
    disabled = false,
    invalid = false,
    label = 'Verification code',
}) => {
    const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));

    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    const updateOtp = (nextOtp: string[]) => {
        setOtp(nextOtp);
        onOtpChange(nextOtp.join(''));
    };

    const focusInput = (index: number) => {
        inputRefs.current[index]?.focus();
    };

    useEffect(() => {
        if (autoFocus) {
            focusInput(0);
        }
    }, [autoFocus]);

    const handleInputChange = (
        index: number,
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const rawValue = event.currentTarget.value;
        const digits = rawValue.replace(/\D/g, '');

        const nextOtp = [...otp];

        // Handle deletion
        if (rawValue === '') {
            nextOtp[index] = '';
            updateOtp(nextOtp);
            return;
        }

        // Ignore non-numeric input
        if (!digits) return;

        // Distribute typed or autofilled digits across inputs
        const availableDigits = digits.slice(0, OTP_LENGTH - index);

        availableDigits.split('').forEach((digit, offset) => {
            nextOtp[index + offset] = digit;
        });

        updateOtp(nextOtp);

        const nextIndex = Math.min(
            index + availableDigits.length,
            OTP_LENGTH - 1
        );

        focusInput(nextIndex);
    };

    const handleKeyDown = (
        index: number,
        event: React.KeyboardEvent<HTMLInputElement>
    ) => {
        if (event.key === 'Backspace' && otp[index] === '' && index > 0) {
            event.preventDefault();

            const nextOtp = [...otp];
            nextOtp[index - 1] = '';

            updateOtp(nextOtp);
            focusInput(index - 1);
            return;
        }

        if (event.key === 'ArrowLeft' && index > 0) {
            event.preventDefault();
            focusInput(index - 1);
        }

        if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
            event.preventDefault();
            focusInput(index + 1);
        }
    };

    const handlePaste = (
        index: number,
        event: React.ClipboardEvent<HTMLInputElement>
    ) => {
        event.preventDefault();

        const digits = event.clipboardData
            .getData('text')
            .replace(/\D/g, '')
            .slice(0, OTP_LENGTH - index);

        if (!digits) return;

        const nextOtp = [...otp];

        digits.split('').forEach((digit, offset) => {
            nextOtp[index + offset] = digit;
        });

        updateOtp(nextOtp);

        const nextIndex = Math.min(index + digits.length, OTP_LENGTH - 1);

        focusInput(nextIndex);
    };

    const inputStyles = [
        'h-12 w-11 rounded-control border bg-surface',
        'text-center text-lg font-semibold tabular-nums text-foreground',
        'shadow-sm outline-none transition-colors duration-150',
        'disabled:cursor-not-allowed disabled:opacity-50',
        invalid
            ? 'border-danger focus-visible:ring-2 focus-visible:ring-danger'
            : 'border-input focus-visible:ring-2 focus-visible:ring-ring',
    ].join(' ');

    return (
        <div
            className={['flex flex-col items-center', className]
                .filter(Boolean)
                .join(' ')}
        >
            <div
                role="group"
                aria-label={label}
                className="flex items-center justify-center gap-2 sm:gap-3"
            >
                {otp.map((value, index) => (
                    <input
                        key={index}
                        ref={(element) => {
                            inputRefs.current[index] = element;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete={index === 0 ? 'one-time-code' : 'off'}
                        aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                        aria-invalid={invalid || undefined}
                        value={value}
                        maxLength={OTP_LENGTH}
                        disabled={disabled}
                        className={inputStyles}
                        onChange={(event) => handleInputChange(index, event)}
                        onKeyDown={(event) => handleKeyDown(index, event)}
                        onPaste={(event) => handlePaste(index, event)}
                        onFocus={(event) => event.currentTarget.select()}
                    />
                ))}
            </div>
        </div>
    );
};

export default CodeField;
