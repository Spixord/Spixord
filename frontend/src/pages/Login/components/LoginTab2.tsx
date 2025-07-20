import React, { useState } from 'react';
import InputField from '../../../components/InputField';

interface LoginTab2Props {
    password: string;
    setPassword: (password: string) => void;
}

export const LoginTab2: React.FC<LoginTab2Props> = ({
    password,
    setPassword,
}) => {
    const [passwordError, setPasswordError] = useState<string>('');

    const handlePasswordChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const newPassword = event.target.value;
        setPassword(newPassword);

        // Validate password length
        if (newPassword.length < 8) {
            setPasswordError('Password must have at least 8 characters');
        } else {
            setPasswordError('');
        }
    };

    return (
        <div>
            <div className="relative w-[24vw] max-md:w-[60vw] items-center justify-center">
                <InputField
                    label={'Password'}
                    type={'password'}
                    id={'password'}
                    placeholder={'Enter your password'}
                    value={password}
                    onChange={handlePasswordChange}
                    error={passwordError}
                />
            </div>
        </div>
    );
};
