import InputField from '@components/InputField';
import React, { useState } from 'react';
import { Button } from '@components/Button';
import {
    validateConfirmPassword,
    validateFirstName,
    validateLastName,
    validatePassword,
} from '@features/authentication/Validations';
import { DialogBox } from '@components/DialogBox';
import Check from '@assets/svg/check';
import Cross from '@assets/svg/cross';

interface SignupTab2Props {
    onContinue: () => void;
    email: string;
    password: string;
    setPassword: (password: string) => void;
    re_password: string;
    setRePassword: (rePassword: string) => void;
    firstName: string;
    setFirstName: (firstName: string) => void;
    lastName: string;
    setLastName: (lastName: string) => void;
}

const SignupTab2: React.FC<SignupTab2Props> = ({
    onContinue,
    email,
    password,
    setPassword,
    re_password,
    setRePassword,
    firstName,
    setFirstName,
    lastName,
    setLastName,
}) => {
    const [passwordError, setPasswordError] = useState({
        hasMinLength: false,
        hasUpperCase: false,
        hasLowerCase: false,
        hasNumber: false,
        hasSpecialCharacter: false,
        hasNoEmailFirstNameLastName: false,
    });
    const [confirmPasswordError, setConfirmPasswordError] = useState('');
    const [firstNameError, setFirstNameError] = useState('');
    const [lastNameError, setLastNameError] = useState('');
    const [showDialog, setShowDialog] = useState(false);

    const handleContinue2Click = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();

        const err1 = validateFirstName(firstName);
        const err2 = validateLastName(lastName);
        const {
            hasMinLength,
            hasUpperCase,
            hasLowerCase,
            hasNumber,
            hasSpecialCharacter,
            hasNoEmailFirstNameLastName,
        } = validatePassword(password, firstName, lastName, email);
        const err4 = validateConfirmPassword(re_password, password);

        setFirstNameError(err1);
        setLastNameError(err2);
        setConfirmPasswordError(err4);

        if (
            err1 === '' &&
            err2 === '' &&
            hasMinLength &&
            hasLowerCase &&
            hasUpperCase &&
            hasNumber &&
            hasSpecialCharacter &&
            hasNoEmailFirstNameLastName &&
            err4 === ''
        ) {
            onContinue();
        } else {
            setShowDialog(true);
        }
    };

    const passwordRequirements = [
        {
            label: 'At least 8 characters',
            met: passwordError.hasMinLength,
        },
        {
            label: 'At least 1 lowercase letter',
            met: passwordError.hasLowerCase,
        },
        {
            label: 'At least 1 uppercase letter',
            met: passwordError.hasUpperCase,
        },
        {
            label: 'At least 1 number',
            met: passwordError.hasNumber,
        },
        {
            label: 'At least 1 special character',
            met: passwordError.hasSpecialCharacter,
        },
        {
            label: 'Does not contain your email, first name or last name',
            met: passwordError.hasNoEmailFirstNameLastName,
        },
    ];

    return (
        <div>
            <div className="relative w-full">
                <InputField
                    label="First Name"
                    id={'firstName'}
                    type="text"
                    placeholder="Enter your first name"
                    value={firstName}
                    onChange={(event) => {
                        const newFirstName = event.target.value;
                        setFirstName(newFirstName);
                        const err = validateFirstName(newFirstName);
                        setFirstNameError(err);
                    }}
                    error={firstNameError}
                />

                <InputField
                    label="Last Name"
                    id={'lastName'}
                    type="text"
                    placeholder="Enter your last name"
                    value={lastName}
                    onChange={(event) => {
                        const newLastName = event.target.value;
                        setLastName(newLastName);
                        const err = validateLastName(newLastName);
                        setLastNameError(err);
                    }}
                    error={lastNameError}
                />

                <InputField
                    label="Password"
                    id={'password'}
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => {
                        const newPassword = event.target.value;
                        setPassword(newPassword);
                        const {
                            hasMinLength,
                            hasUpperCase,
                            hasLowerCase,
                            hasNumber,
                            hasSpecialCharacter,
                            hasNoEmailFirstNameLastName,
                        } = validatePassword(
                            newPassword,
                            firstName,
                            lastName,
                            email
                        );
                        setPasswordError({
                            hasMinLength,
                            hasUpperCase,
                            hasLowerCase,
                            hasNumber,
                            hasSpecialCharacter,
                            hasNoEmailFirstNameLastName,
                        });
                    }}
                    onFocus={() => setShowDialog(true)}
                    onBlur={() => setShowDialog(false)}
                />

                {showDialog && (
                    <DialogBox
                        content={
                            <div className="space-y-2">
                                {passwordRequirements.map(({ label, met }) => {
                                    const StatusIcon = met ? Check : Cross;

                                    return (
                                        <div
                                            key={label}
                                            className="flex items-center gap-2"
                                        >
                                            <StatusIcon
                                                classname={`h-5 w-5 shrink-0 fill-current ${
                                                    met
                                                        ? 'text-success'
                                                        : 'text-danger'
                                                }`}
                                                height="20px"
                                                width="20px"
                                            />

                                            <span
                                                className={`text-sm ${
                                                    met
                                                        ? 'text-success'
                                                        : 'text-danger'
                                                }`}
                                            >
                                                {label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        }
                        className={'top-0 w-96 text-sm'}
                    />
                )}

                <InputField
                    label="Confirm Password"
                    type="password"
                    placeholder="Confirm your password"
                    value={re_password}
                    onChange={(event) => {
                        const newRePassword = event.target.value;
                        setRePassword(newRePassword);
                        const err = validateConfirmPassword(
                            newRePassword,
                            password
                        );
                        setConfirmPasswordError(err);
                    }}
                    error={confirmPasswordError}
                    id={''}
                />
            </div>
            <br />
            <div className="mt-6 flex w-full justify-end">
                <Button
                    className="w-full"
                    text="Next Step"
                    type="button"
                    onClick={handleContinue2Click}
                    isForwardStep
                />
            </div>
        </div>
    );
};

export default SignupTab2;
