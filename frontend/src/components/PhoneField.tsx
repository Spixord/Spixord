import React from 'react';
import { motion } from 'framer-motion';
import PhoneInput from 'react-phone-input-2';
import '../assets/css/phonefield.css';
import 'react-phone-input-2/lib/style.css';

interface PhoneFieldProps {
    label: string;
    placeholder?: string;
    value?: string;
    onChange?: (value: string) => void;
    error?: string;
    onFocus?: () => void;
    onBlur?: () => void;
    readonly?: boolean;
    classname?: string;
    input_classname?: string;
}

const PhoneField: React.FC<PhoneFieldProps> = ({
    label,
    placeholder,
    value = '',
    onChange,
    error,
    onFocus,
    onBlur,
    readonly,
    classname,
    input_classname,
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
                enableSearch={true}
                value={value}
                onChange={onChange}
                onFocus={onFocus}
                onBlur={onBlur}
                disabled={readonly}
                inputProps={{
                    name: label,
                    placeholder,
                    className: input_classname,
                }}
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
