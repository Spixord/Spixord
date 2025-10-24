import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface InputFieldProps {
    label: string;
    type: string;
    placeholder?: string;
    id: string;
    pattern?: string;
    value?: string;
    name?: string;
    onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
    error?: string;
    onFocus?: (event: React.FocusEvent<HTMLInputElement>) => void;
    onBlur?: (event: React.FocusEvent<HTMLInputElement>) => void;
    readonly?: boolean;
    classname?: string;
    input_classname?: string;
}

const InputField: React.FC<InputFieldProps> = ({
    label,
    type,
    placeholder,
    pattern,
    value = '',
    name,
    onChange,
    error,
    onFocus,
    onBlur,
    readonly,
    classname,
    input_classname,
    id,
}) => {
    const dateInputRef = useRef<HTMLInputElement>(null);
    const [showPassword, setShowPassword] = useState(false);

    // Custom calendar icon SVG with conditional color based on dark mode
    const CalendarIcon = () => (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-gray-600 dark:text-white"
        >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
    );

    // Eye open icon (password visible)
    const EyeOpenIcon = () => (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-gray-600 dark:text-white"
        >
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>
    );

    // Eye closed icon (password hidden)
    const EyeClosedIcon = () => (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-gray-600 dark:text-white"
        >
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
            <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>
    );

    // Function to handle clicking the calendar icon
    const handleCalendarIconClick = () => {
        if (dateInputRef.current) {
            dateInputRef.current.showPicker();
        }
    };

    // Function to toggle password visibility
    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    // Determine the actual input type (for password toggle)
    const inputType = type === 'password' && showPassword ? 'text' : type;

    return (
        <div className={`flex flex-col ${classname}`}>
            {label && (
                <label
                    htmlFor={id}
                    className="mt-3 mb-2 font-bold dark:font-normal dark:text-neutral-500"
                >
                    {label}
                </label>
            )}
            <div className="relative">
                <input
                    ref={type === 'date' ? dateInputRef : undefined}
                    type={inputType}
                    id={id}
                    name={name}
                    placeholder={placeholder}
                    pattern={pattern}
                    className={`mb-0.5 w-full rounded-xl border-2 p-2.5 text-sm outline-hidden dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300 dark:placeholder-neutral-600 ${
                        error
                            ? 'border-red-500 dark:border-red-500'
                            : 'focus:border-blue-400 dark:focus:border-blue-600'
                    } transition-all duration-300 ease-in-out ${input_classname} ${
                        type === 'date'
                            ? 'dark:color-scheme-dark appearance-none'
                            : ''
                    } ${type === 'password' || type === 'date' ? 'pr-12' : ''}`}
                    value={value}
                    onChange={onChange}
                    onFocus={onFocus}
                    onBlur={onBlur}
                    {...(readonly && { readOnly: true })}
                    // Hide the default calendar icon for date inputs
                    style={
                        type === 'date'
                            ? {
                                  colorScheme: 'dark',
                                  // The following are browser-specific ways to hide the default calendar icon
                                  WebkitAppearance: 'none',
                              }
                            : undefined
                    }
                />
                {type === 'date' && (
                    <div
                        className="absolute top-3 right-3 cursor-pointer transition-opacity hover:opacity-70"
                        onClick={handleCalendarIconClick}
                    >
                        <CalendarIcon />
                    </div>
                )}
                {type === 'password' && (
                    <div
                        className="absolute top-3 right-3 cursor-pointer transition-opacity hover:opacity-70"
                        onClick={togglePasswordVisibility}
                    >
                        {showPassword ? <EyeClosedIcon /> : <EyeOpenIcon />}
                    </div>
                )}
            </div>
            {error && (
                <motion.div
                    className="pl-3 text-[0.8em] text-red-500"
                    initial={{ opacity: 0, y: -10 }}
                    animate={
                        error ? { opacity: 1, y: 0 } : { opacity: 0, y: 1000 }
                    }
                    transition={{ duration: 0.3 }}
                >
                    {error}
                </motion.div>
            )}
        </div>
    );
};

export default InputField;
