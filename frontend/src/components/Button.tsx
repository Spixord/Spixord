import React, { type ButtonHTMLAttributes } from 'react';
import '@assets/css/button.css';
import LeftArrow from '@assets/svg/leftarrow';
import RightArrow from '@assets/svg/rightarrow';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    classname?: string;
    text: string;
    isForwardStep?: boolean;
    isPreviousStep?: boolean;
    fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
    classname = '',
    className = '',
    text,
    isForwardStep = false,
    isPreviousStep = false,
    fullWidth = false,
    type = 'button',
    disabled = false,
    ...restProps
}) => {
    return (
        <button
            type={type}
            disabled={disabled}
            className={[
                'spx-btn',
                'spx-btn-primary',
                'spx-btn-shine',
                fullWidth && 'w-full',
                'px-4',
                classname,
                className,
            ]
                .filter(Boolean)
                .join(' ')}
            {...restProps}
        >
            <span className="relative z-10 flex items-center justify-center gap-2">
                {isPreviousStep && (
                    <LeftArrow
                        width="20px"
                        className="shrink-0 fill-current"
                        aria-hidden="true"
                    />
                )}

                <span className="text-sm font-semibold">{text}</span>

                {isForwardStep && (
                    <RightArrow
                        width="20px"
                        className="shrink-0 fill-current"
                        aria-hidden="true"
                    />
                )}
            </span>
        </button>
    );
};
