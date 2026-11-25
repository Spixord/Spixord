import React from 'react';
import { motion } from 'motion/react';
import { PhoneInput } from 'react-international-phone';
import 'react-international-phone/style.css';
import '@assets/css/phonefield.css';

interface PhoneFieldProps {
    id: string;
    label: string;
    value?: string;
    onChange?: (value: string) => void;
    error?: string;
    onFocus?: () => void;
    onBlur?: () => void;
    readOnly?: boolean;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    placeholder?: string;
    autoComplete?: string;
    className?: string;
    phoneContainerClassName?: string;
    phoneInputClassName?: string;
    countrySelectorClassName?: string;
    dropdownClassName?: string;
}

const PhoneField: React.FC<PhoneFieldProps> = ({
    id,
    label,
    value = '',
    onChange,
    error,
    onFocus,
    onBlur,
    readOnly = false,
    disabled = false,
    required = false,
    name,
    placeholder = 'Enter phone number',
    autoComplete = 'tel',
    className = '',
    phoneContainerClassName = '',
    phoneInputClassName = '',
    countrySelectorClassName = '',
    dropdownClassName = '',
}) => {
    const errorId = `${id}-error`;

    return (
        <div className={`flex flex-col ${className}`}>
            <label
                htmlFor={id}
                className="mt-3 mb-2 font-sans text-sm font-medium text-foreground"
            >
                {label}
                {required && <span className="ml-1 text-danger">*</span>}
            </label>

            <PhoneInput
                className={`custom-phone-container ${error ? 'custom-phone-container--error' : ''} ${phoneContainerClassName} `}
                inputClassName={`
                    custom-phone-input
                    ${phoneInputClassName}
                `}
                countrySelectorStyleProps={{
                    buttonClassName: `
                        custom-country-selector
                        ${countrySelectorClassName}
                    `,
                    dropdownStyleProps: {
                        className: `
                            custom-dropdown
                            ${dropdownClassName}
                        `,
                        listItemClassName: 'custom-dropdown-listitem',
                        listItemCountryNameClassName:
                            'custom-dropdown-countryname',
                    },
                }}
                inputProps={{
                    id,
                    name,
                    placeholder,
                    autoComplete,
                    required,
                    'aria-invalid': Boolean(error),
                    'aria-describedby': error ? errorId : undefined,
                }}
                value={value}
                onChange={onChange}
                onFocus={onFocus}
                onBlur={onBlur}
                disabled={disabled || readOnly}
            />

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

export default PhoneField;
