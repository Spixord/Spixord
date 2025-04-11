import React, { RefObject, useEffect, useRef, useState } from 'react';

interface CodeFieldProps {
    classname?: string;
    onOtpChange: (otp: string) => void;
}

const CodeField: React.FC<CodeFieldProps> = ({ classname, onOtpChange }) => {
    const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
    const [activeInput, setActiveInput] = useState(0); // Track the currently active input
    const inputs = Array.from({ length: 6 }, () =>
        useRef<HTMLInputElement>(null)
    ) as RefObject<HTMLInputElement>[];

    const handleInputChange = (
        index: number,
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        if (index !== activeInput) return; // Only allow input in the active box

        const value = event.target.value;

        if (isNaN(Number(value)) || value === '') return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        if (value !== '') {
            if (index < otp.length - 1) {
                setActiveInput(index + 1); // Move to the next input
                inputs[index + 1].current?.focus();
            }
        }

        onOtpChange(newOtp.join(''));
    };

    const handleKeyDown = (
        index: number,
        event: React.KeyboardEvent<HTMLInputElement>
    ) => {
        if (index !== activeInput) return; // Only allow backspace in the active box

        const newOtp = [...otp];

        if (event.key === 'Backspace') {
            if (otp[index] === '' && index > 0) {
                setActiveInput(index - 1); // Move to the previous input first
                setTimeout(() => inputs[index - 1].current?.focus(), 0); // Ensure focus update
                newOtp[index - 1] = '';
                setOtp(newOtp);
            } else if (otp[index] !== '') {
                newOtp[index] = '';
                setOtp(newOtp);
            }
        }

        onOtpChange(newOtp.join(''));
    };

    useEffect(() => {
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
                        tabIndex={index === activeInput ? 0 : -1} // Only the active input is tabbable
                    />
                ))}
            </div>
        </div>
    );
};

export default CodeField;
