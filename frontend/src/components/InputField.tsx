import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface InputFieldProps extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    | 'type'
    | 'id'
    | 'value'
    | 'defaultValue'
    | 'onChange'
    | 'className'
    | 'readOnly'
> {
    label: string;
    type: React.HTMLInputTypeAttribute;
    id: string;
    value?: string;
    onChange?: React.ChangeEventHandler<HTMLInputElement>;
    error?: string;
    readOnly?: boolean;
    className?: string;
    inputClassName?: string;
}

const CalendarIcon: React.FC = () => (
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
        aria-hidden="true"
    >
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
);

const EyeOpenIcon: React.FC = () => (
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
        aria-hidden="true"
    >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const EyeClosedIcon: React.FC = () => (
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
        aria-hidden="true"
    >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
);

const InputField: React.FC<InputFieldProps> = ({
    label,
    type,
    id,
    value = '',
    onChange,
    error,
    readOnly = false,
    className = '',
    inputClassName = '',
    ...inputProps
}) => {
    const dateInputRef = useRef<HTMLInputElement>(null);
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === 'password';
    const isDate = type === 'date';

    const inputType = isPassword && showPassword ? 'text' : type;

    const handleCalendarIconClick = () => {
        const input = dateInputRef.current;

        if (!input) return;

        try {
            if (typeof input.showPicker === 'function') {
                input.showPicker();
            } else {
                input.focus();
            }
        } catch {
            input.focus();
        }
    };

    const togglePasswordVisibility = () => {
        setShowPassword((previous) => !previous);
    };

    const errorId = `${id}-error`;
    const describedBy =
        [inputProps['aria-describedby'], error ? errorId : undefined]
            .filter(Boolean)
            .join(' ') || undefined;

    return (
        <div className={`flex flex-col ${className}`}>
            {label && (
                <label
                    htmlFor={id}
                    className="mt-3 mb-2 font-sans text-sm font-medium text-foreground"
                >
                    {label}
                    {inputProps.required && (
                        <span className="ml-1 text-danger">*</span>
                    )}
                </label>
            )}

            <div className="relative">
                <input
                    {...inputProps}
                    ref={isDate ? dateInputRef : undefined}
                    type={inputType}
                    id={id}
                    value={value}
                    onChange={onChange}
                    readOnly={readOnly}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    className={`mb-0.5 w-full rounded-control border bg-surface px-3 py-2.5 font-sans text-sm text-foreground transition-colors duration-200 placeholder:text-muted-foreground read-only:cursor-default read-only:bg-surface-muted focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                        isPassword || isDate ? 'pr-12' : ''
                    } ${
                        error
                            ? 'border-danger focus-visible:ring-danger'
                            : 'border-input focus-visible:ring-ring'
                    } ${
                        isDate
                            ? '[&::-webkit-calendar-picker-indicator]:pointer-events-none [&::-webkit-calendar-picker-indicator]:opacity-0'
                            : ''
                    } ${inputClassName} `}
                />

                {isDate && (
                    <button
                        type="button"
                        onClick={handleCalendarIconClick}
                        aria-label="Open date picker"
                        className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <CalendarIcon />
                    </button>
                )}

                {isPassword && (
                    <button
                        type="button"
                        onClick={togglePasswordVisibility}
                        aria-label={
                            showPassword ? 'Hide password' : 'Show password'
                        }
                        aria-pressed={showPassword}
                        className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        {showPassword ? <EyeClosedIcon /> : <EyeOpenIcon />}
                    </button>
                )}
            </div>

            {error && (
                <motion.p
                    id={errorId}
                    role="alert"
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="pt-1 pl-3 text-xs text-danger"
                >
                    {error}
                </motion.p>
            )}
        </div>
    );
};

export default InputField;
