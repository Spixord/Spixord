import React, { RefObject, useEffect, useRef, useState } from 'react';

interface CodeFieldProps {
    classname?: string;
    onOtpChange: (otp: string) => void;
}

const CodeField: React.FC<CodeFieldProps> = ({ classname, onOtpChange }) => {
    const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
    const inputs = Array.from({ length: 6 }, () =>
        useRef<HTMLInputElement>(null)
    ) as RefObject<HTMLInputElement>[];

    const handleInputChange = (
        index: number,
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const value = event.target.value;

        if (isNaN(Number(value)) || value === '') return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        onOtpChange(newOtp.join(''));

        // Move to the next input or blur if last
        if (index < otp.length - 1) {
            inputs[index + 1].current?.focus();
        } else {
            inputs[index].current?.blur();
        }
    };

    const handleKeyDown = (
        index: number,
        event: React.KeyboardEvent<HTMLInputElement>
    ) => {
        const newOtp = [...otp];

        if (event.key === 'Backspace') {
            if (otp[index] === '' && index > 0) {
                // Clear the previous input and move focus to it
                newOtp[index - 1] = '';
                setOtp(newOtp);
                inputs[index - 1].current?.focus();
            } else if (otp[index] !== '') {
                // Clear the current input
                newOtp[index] = '';
                setOtp(newOtp);
            }
        }

        onOtpChange(newOtp.join(''));
    };

    useEffect(() => {
        // Focus the first input on mount
        inputs[0].current?.focus();
    }, []);

    return (
        <div
            className={`flex flex-col items-center rounded-lg p-6 ${classname}`}
        >
            <div className="mt-4 flex space-x-2">
                {otp.map((value, index) => (
                    <input
                        key={index}
                        ref={inputs[index]}
                        type="text"
                        value={value}
                        maxLength={1}
                        className="h-12 w-10 rounded-sm bg-neutral-100 text-center shadow-md outline-hidden focus:border-2 focus:border-neutral-300 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-700"
                        onChange={(event) => handleInputChange(index, event)}
                        onKeyDown={(event) => handleKeyDown(index, event)}
                    />
                ))}
            </div>
        </div>
    );
};

export default CodeField;
