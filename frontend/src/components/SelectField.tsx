import React from 'react';

interface SelectFieldProps {
    id: string;
    placeholder?: string;
    label: string;
    value?: string;
    onChange: React.ChangeEventHandler<HTMLSelectElement>;
    error?: string;
    options: string[];
    defaultOption?: string;
    readOnly?: boolean;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    className?: string;
    selectClassName?: string;
}

const SelectField: React.FC<SelectFieldProps> = ({
    id,
    placeholder,
    label,
    value,
    onChange,
    error,
    options,
    defaultOption,
    readOnly = false,
    disabled = false,
    required = false,
    name,
    className = '',
    selectClassName = '',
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

            <div className="relative">
                <select
                    id={id}
                    name={name}
                    {...(value !== undefined
                        ? { value }
                        : { defaultValue: defaultOption })}
                    onChange={onChange}
                    disabled={disabled || readOnly}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                    className={`mb-0.5 w-full appearance-none rounded-control border bg-surface px-3 py-2.5 pr-10 font-sans text-sm text-foreground transition-colors duration-200 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                        error
                            ? 'border-danger focus-visible:ring-danger'
                            : 'border-input focus-visible:ring-ring'
                    } ${selectClassName} `}
                >
                    {placeholder && <option value="">{placeholder}</option>}
                    {options.map((option, index) => (
                        <option key={`${option}-${index}`} value={option}>
                            {option}
                        </option>
                    ))}
                </select>

                <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                >
                    <path
                        d="m5 7.5 5 5 5-5"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </div>

            {error && (
                <p
                    id={errorId}
                    role="alert"
                    className="pt-1 pl-3 text-xs text-danger"
                >
                    {error}
                </p>
            )}
        </div>
    );
};

export default SelectField;
