import React, { RefObject, useEffect, useRef, useState } from 'react';

interface CodeFieldProps {
    onVerify: (otp: string) => void;
}

const CodeField: React.FC<CodeFieldProps> = ({ onVerify }) => {
    const [otp, setOtp] = useState<string[]>(Array(6).fill(''));
    const inputs: RefObject<HTMLInputElement>[] = Array.from(
        { length: 6 },
        () => useRef<HTMLInputElement>(null)
    );

    const handleInputChange = (
        index: number,
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const value = event.target.value;

        if (isNaN(Number(value)) || value === '') return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Move to the next input
        if (index < otp.length - 1 && value !== '') {
            inputs[index + 1].current?.focus();
        }
    };

    const handleKeyDown = (
        index: number,
        event: React.KeyboardEvent<HTMLInputElement>
    ) => {
        if (event.key === 'Backspace') {
            if (otp[index] === '' && index > 0) {
                // Move to the previous input on Backspace
                inputs[index - 1].current?.focus();
            } else if (otp[index] !== '') {
                // Clear the current input if it's not empty
                const newOtp = [...otp];
                newOtp[index] = '';
                setOtp(newOtp);
            }
        }
    };

    const handleVerify = () => {
        onVerify(otp.join('')); // Combine the OTP digits and pass to the callback
    };

    useEffect(() => {
        // Focus the first input on mount
        inputs[0].current?.focus();
    }, []);

    return (
        <div className="flex flex-col items-center bg-white p-6 rounded-lg shadow-lg">
            <h1 className="text-2xl font-bold mb-2">OTP Verification</h1>
            <p className="text-gray-700">
                Enter the OTP you received at{' '}
                <span className="font-bold">+91 ******876</span>
            </p>
            <div className="flex space-x-2 mt-4">
                {otp.map((value, index) => (
                    <input
                        key={index}
                        ref={inputs[index]}
                        type="text"
                        value={value}
                        maxLength={1}
                        className="w-10 h-10 border rounded text-center focus:outline-blue-500"
                        onChange={(event) => handleInputChange(index, event)}
                        onKeyDown={(event) => handleKeyDown(index, event)}
                    />
                ))}
            </div>
            <button
                onClick={handleVerify}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
                Verify OTP
            </button>
        </div>
    );
};

export default CodeField;
