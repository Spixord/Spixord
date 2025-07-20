import React, { MouseEventHandler } from 'react';
import '../assets/css/button.css';
import LeftArrow from '@assets/svg/leftarrow';
import RightArrow from '@assets/svg/rightarrow';

interface ButtonProps {
    classname?: string;
    text: string;
    onClick: MouseEventHandler<HTMLButtonElement>;
    isForwardStep?: boolean;
    isPreviousStep?: boolean;
    type?: 'button' | 'submit' | 'reset';
    [key: string]: unknown;
}

export const Button: React.FC<ButtonProps> = ({
    classname,
    text,
    onClick,
    isForwardStep,
    isPreviousStep,
    type = 'button',
    ...restProps
}) => {
    return (
        <button
            className={`btn btn-hover h-12 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl bg-neutral-950 px-4 text-white dark:bg-neutral-100 dark:font-bold dark:text-neutral-950 ${classname}`}
            onClick={onClick}
            type={type}
            {...restProps}
        >
            <div className={'flex items-center justify-center'}>
                {isPreviousStep && (
                    <LeftArrow
                        width="24px"
                        classname="fill-neutral-100 dark:fill-neutral-950"
                    />
                )}
                <span className="text-sm">{text}</span>
                {isForwardStep && (
                    <RightArrow
                        width="24px"
                        classname="fill-neutral-100 dark:fill-neutral-950"
                    />
                )}
            </div>
        </button>
    );
};
