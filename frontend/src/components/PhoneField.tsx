import React from 'react';
import { motion } from 'framer-motion';
import { PhoneInput } from 'react-international-phone';
import 'react-international-phone/style.css';
import '@assets/css/phonefield.css';

interface PhoneFieldProps {
    label: string;
    value?: string;
    onChange?: (value: string) => void;
    error?: string;
    onFocus?: () => void;
    onBlur?: () => void;
    readonly?: boolean;
    classname?: string;
    phoneContainerClassName?: string;
    phoneInputClassName?: string;
    countrySelectorClassName?: string;
    dropdownClassName?: string;
}

const PhoneField: React.FC<PhoneFieldProps> = ({
    label,
    value = '',
    onChange,
    error,
    onFocus,
    onBlur,
    readonly,
    classname,
    phoneContainerClassName,
    phoneInputClassName,
    countrySelectorClassName,
    dropdownClassName,
}) => {
    return (
        <div className={`flex flex-col ${classname}`}>
            <label
                htmlFor={label}
                className="mt-3 mb-2 font-bold dark:font-normal dark:text-neutral-500"
            >
                {label}
            </label>
            <PhoneInput
                className={`phone-input-container ${phoneContainerClassName}`}
                inputClassName={`phone-input-field ${phoneInputClassName}`}
                countrySelectorStyleProps={{
                    buttonClassName: `${countrySelectorClassName}`,
                    dropdownStyleProps: {
                        className: `${dropdownClassName}`,
                        listItemClassName: 'custom-dropdown-listitem',
                        listItemCountryNameClassName:
                            'custom-dropdown-countryname',
                    },
                }}
                value={value}
                onChange={onChange}
                onFocus={onFocus}
                onBlur={onBlur}
                disabled={readonly}
            />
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

export default PhoneField;
