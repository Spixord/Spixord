import React, { useCallback, useEffect, useState, useRef } from 'react';
import InputField from '@components/InputField';
import { Button } from '@components/Button';
import SelectField from '@components/SelectField';
import { UserProfilePicture } from '@components/UserProfilePicture';
import { Text } from '@components/Text';
import { TextLink } from '@components/TextLink';
import { Heading } from '@components/Heading';
import Modal from '@components/Modal';
import CodeField from '@components/CodeField';
import { sendVerificationEmail } from '@graphql/mutations/SendVerificationCodeMutation';
import { useSnackbar } from 'notistack';
import { verifyEmail } from '@graphql/mutations/VerifyEmailMutation';
import {
    SendVerificationCodeInput,
    SendVerificationCodeMutation$data,
} from '@graphql/mutations/__generated__/SendVerificationCodeMutation.graphql';
import {
    VerifyEmailMutation$data,
    VerifyEmailWithCodeInput,
} from '@graphql/mutations/__generated__/VerifyEmailMutation.graphql';
import Check from '@assets/svg/check';
import Badge from '@components/Badge';
import Warn from '@assets/svg/warn';
import { updateUserDetails } from '@graphql/mutations/UpdateUserDetailsMutation';
import { UpdateUserDetailsMutation$data } from '@graphql/mutations/__generated__/UpdateUserDetailsMutation.graphql';
import {Role} from '../../../types/user'

interface User {
    firstName: string;
    lastName: string;
    email: string;
    dateOfBirth: string;
    gender: string;
    address: string;
    preferredLang: string;
    company: string;
    jobTitle: string;
    industry: string;
    experience: string;
    isVerified: boolean;
    roles: Role[];
}

interface AccountDetailsProps {
    user: User;
}

export const AccountDetails: React.FC<AccountDetailsProps> = ({ user }) => {
    const [formData, setFormData] = useState({
        firstName: user.firstName,
        lastName: user.lastName,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        address: user.address,
        preferredLang: user.preferredLang,
        company: user.company,
        jobTitle: user.jobTitle,
        industry: user.industry,
        experience: user.experience,
        roles: user.roles || [],
    });
    const [email] = useState<string>(user.email);

    // Ref to track the latest form data to avoid race conditions
    const formDataRef = useRef(formData);
    const [hasChanges, setHasChanges] = useState(false);
    const hasChangesRef = useRef(false);

    const [isVerified, setIsVerified] = useState<boolean>(user.isVerified);
    const [isEditName, setIsEditName] = useState<boolean>(true);
    const [isEditDob, setIsEditDob] = useState<boolean>(true);
    const [isEditGender, setIsEditGender] = useState<boolean>(true);
    const [isEditAddress, setIsAddress] = useState<boolean>(true);
    const [isEditLang, setIsEditLang] = useState<boolean>(true);
    const [isEditJob, setIsEditJob] = useState<boolean>(true);
    const [isEditIndustry, setIsEditIndustry] = useState<boolean>(true);
    const [isEditExperience, setIsEditExperience] = useState<boolean>(true);
    const [isModalOpen, setModalOpen] = useState(false);
    const [code, setCode] = useState<string>('');
    const [resendCooldown, setResendCooldown] = useState<number>(0);

    const { enqueueSnackbar, closeSnackbar } = useSnackbar();

    // Update refs whenever state changes
    useEffect(() => {
        formDataRef.current = formData;
    }, [formData]);

    useEffect(() => {
        hasChangesRef.current = hasChanges;
    }, [hasChanges]);

    useEffect(() => {
        let timer: NodeJS.Timeout;
        if (resendCooldown > 0) {
            timer = setTimeout(
                () => setResendCooldown(resendCooldown - 1),
                1000
            );
        }
        return () => clearTimeout(timer);
    }, [resendCooldown]);

    const handleSave = useCallback(() => {
        // Use the ref to get the most current form data
        const currentFormData = formDataRef.current;
        console.log('Saving full form data:', currentFormData);

        const input = {
            ...currentFormData,
            experience: parseInt(currentFormData.experience, 10),
        };

        updateUserDetails(
            input,
            (response: UpdateUserDetailsMutation$data) => {
                const updateResponse = response.updateUserDetails;

                if (updateResponse && updateResponse.success) {
                    enqueueSnackbar('Profile updated successfully!', {
                        variant: 'success',
                        autoHideDuration: 3000,
                    });
                    setHasChanges(false);
                } else {
                    enqueueSnackbar('Error updating profile', {
                        variant: 'error',
                    });
                }
            },
            (error) => {
                console.error('Error updating profile:', error);
                enqueueSnackbar('Failed to update profile', {
                    variant: 'error',
                });
            }
        );
    }, [enqueueSnackbar]);

    useEffect(() => {
        if (hasChanges) {
            const snackbarKey = enqueueSnackbar('Unsaved changes', {
                persist: true,
                anchorOrigin: { vertical: 'bottom', horizontal: 'center' },
                action: (key) => (
                    <Button
                        classname={'mr-2'}
                        onClick={() => {
                            closeSnackbar(key);
                            // Small delay to ensure all state updates are processed
                            setTimeout(() => {
                                handleSave();
                            }, 0);
                        }}
                        text={'Save'}
                    />
                ),
                style: {
                    padding: '12px',
                },
            });

            // Cleanup function to close snackbar when hasChanges becomes false
            return () => {
                if (!hasChangesRef.current) {
                    closeSnackbar(snackbarKey);
                }
            };
        }
    }, [hasChanges, enqueueSnackbar, closeSnackbar, handleSave]);

    const handleInputChange = useCallback(
        (field: keyof typeof formData) =>
            (
                event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
            ) => {
                const newValue = event.target.value;

                setFormData((prev) => {
                    const updatedData = {
                        ...prev,
                        [field]: newValue,
                    };
                    console.log(
                        'Updating field:',
                        field,
                        'with value:',
                        newValue
                    );
                    return updatedData;
                });

                setHasChanges(true);
            },
        []
    );

    const handleSendVerificationEmail = () => {
        const sendEmailInput: SendVerificationCodeInput = {
            email,
        };

        if (resendCooldown > 0) return;

        sendVerificationEmail(
            sendEmailInput,
            (response: SendVerificationCodeMutation$data) => {
                const verificationResponse = response?.sendVerificationEmail;

                if (verificationResponse && verificationResponse.success) {
                    enqueueSnackbar('Verification code sent!', {
                        variant: 'success',
                    });
                    setResendCooldown(300);
                } else {
                    enqueueSnackbar(
                        verificationResponse?.errors?.join(', ') ||
                            'An error occurred',
                        { variant: 'error' }
                    );
                }
            },
            (error) => {
                console.error('Error sending verification email:', error);
            }
        );
    };

    const handleVerifyEmail = () => {
        const verifyEmailInput: VerifyEmailWithCodeInput = {
            email,
            code,
        };

        verifyEmail(
            verifyEmailInput,
            (response: VerifyEmailMutation$data) => {
                const verificationResponse = response?.verifyEmail;

                if (verificationResponse && verificationResponse.success) {
                    enqueueSnackbar('Email verified!', { variant: 'success' });
                    setIsVerified(true);
                    setModalOpen(false);
                } else {
                    enqueueSnackbar(
                        verificationResponse?.errors?.join(', ') ||
                            'An error occurred',
                        { variant: 'error' }
                    );
                }
            },
            (error: unknown) => {
                console.error('Error verifying email:', error);
            }
        );
    };


    return (
        <div
            className={
                'max-h-[calc(100vh-160px)] w-full overflow-y-auto px-12 py-8'
            }
        >
            <div className={'mb-8 flex items-center justify-center'}>
                <div className="min-h-full">
                    <UserProfilePicture
                        onClick={() => {}}
                        classname={'h-20 w-20 flex-none text-2xl'}
                        first_name={formData.firstName}
                        last_name={formData.lastName}
                        email={email}
                    />
                </div>
                <div className={'flex-auto pl-4'}>
                    <Text
                        classname={'text-2xl font-bold dark:text-neutral-100'}
                    >
                        {formData.firstName} {formData.lastName}
                    </Text>
                    <div className={'flex items-center gap-2'}>
                        <Text classname={'text-sm text-neutral-500'}>
                            {email}
                        </Text>
                        {!isVerified && (
                            <Badge
                                isBordered={true}
                                variant={'warning'}
                                className={'text-xs'}
                                icon={
                                    <Warn
                                        width={'16px'}
                                        classname={'fill-orange-500'}
                                    />
                                }
                                text={'Not verified'}
                            />
                        )}
                    </div>
                    <TextLink href="/profile">View Profile</TextLink>
                </div>
            </div>
            <Heading text={'Basic Account Details'} />
            <hr className="mt-2 dark:border-neutral-700" />

            <div className={'flex w-full items-center justify-between gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Full name
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        This will be displayed on your profile
                    </Text>
                </div>
                <div className={'flex w-30 flex-auto gap-4'}>
                    <InputField
                        type={'text'}
                        label={'First Name'}
                        readonly={isEditName}
                        id={'firstname'}
                        value={formData.firstName}
                        onChange={handleInputChange('firstName')}
                        classname={`w-1/2`}
                        input_classname={`${isEditName && 'bg-neutral-100'}`}
                    />

                    <InputField
                        type={'text'}
                        label={'Last Name'}
                        readonly={isEditName}
                        id={'lastname'}
                        value={formData.lastName}
                        onChange={handleInputChange('lastName')}
                        classname={'w-1/2'}
                        input_classname={`${isEditName && 'bg-neutral-100 dark:bg-neutral-800'}`}
                    />
                </div>
                {isEditName && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsEditName(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>
            <div className={'flex w-full items-center justify-between gap-4'}>
                <div className={'flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Email
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Add atleast one email address
                    </Text>
                </div>
                <div className={'flex flex-auto'}>
                    <InputField
                        type={'text'}
                        label={'Email'}
                        readonly={true}
                        id={'email'}
                        value={email}
                        classname={'w-full'}
                    />
                </div>
                <div className={'mt-8 ml-4 flex-none'}>
                    {!isVerified ? (
                        <Text
                            classname={
                                'cursor-pointer hover:text-blue-600 dark:text-neutral-100'
                            }
                            onClick={() => {
                                setModalOpen(true);
                                handleSendVerificationEmail();
                            }}
                        >
                            Verify
                        </Text>
                    ) : (
                        <Text classname={'flex text-green-600'}>
                            <Check
                                classname={'fill-green-600'}
                                width={'24px'}
                            />
                            Verified
                        </Text>
                    )}
                    <Modal
                        isOpen={isModalOpen}
                        onClose={() => setModalOpen(false)}
                        size="md"
                        backgroundClass={
                            'bg-linear-to-b from-neutral-200 to-neutral-50 dark:from-neutral-900 dark:to-neutral-800'
                        }
                    >
                        <div className={'p-4'}>
                            <Heading
                                text={'Verify your email'}
                                classname={
                                    'text-center text-2xl dark:text-neutral-100'
                                }
                            />
                            <Text
                                classname={
                                    'mt-2 text-center text-sm text-neutral-500'
                                }
                            >
                                Enter the code sent to {email}
                            </Text>
                            <CodeField
                                classname={'font-bold'}
                                onOtpChange={setCode}
                            />
                            <div className={'flex justify-end'}>
                                <Button
                                    text="Verify"
                                    onClick={handleVerifyEmail}
                                    classname={'w-full bg-blue-500 text-white'}
                                />
                            </div>
                            <Text
                                classname={
                                    'mt-2 flex justify-center gap-1 text-sm'
                                }
                            >
                                <p className={'text-neutral-500'}>
                                    Didn&#39;t receive the code?
                                </p>
                                <button
                                    className={'font-bold text-blue-500'}
                                    onClick={handleSendVerificationEmail}
                                    disabled={resendCooldown > 0}
                                >
                                    {resendCooldown > 0
                                        ? `Resend in ${resendCooldown}s`
                                        : 'Resend Code'}
                                </button>
                            </Text>
                        </div>
                    </Modal>
                </div>
            </div>

            <div
                className={'mb-4 flex w-full items-center justify-center gap-4'}
            >
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Gender
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Specify your gender
                    </Text>
                </div>
                <div className={'w-30 flex-auto'}>
                    <SelectField
                        label={'Gender'}
                        readonly={isEditGender}
                        id={'gender'}
                        onChange={handleInputChange('gender')}
                        options={[
                            'Man',
                            'Woman',
                            'Transgender',
                            'Non-binary/non-conforming',
                            'Prefer not to respond',
                        ]}
                        defaultOption={formData.gender}
                        classname={`w-full`}
                    />
                </div>
                {isEditGender && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsEditGender(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>

            <Heading text={'Personal Information'} />
            <hr className="mt-2 dark:border-neutral-700" />

            <div className={'flex w-full items-center justify-center gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Date of Birth
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Enter your date of birth
                    </Text>
                </div>
                <div className={'w-30 flex-auto'}>
                    <InputField
                        label={'Date of Birth'}
                        readonly={isEditDob}
                        id={'date_of_birth'}
                        type={'date'}
                        value={formData.dateOfBirth}
                        onChange={handleInputChange('dateOfBirth')}
                        classname={`w-full`}
                        input_classname={`${isEditDob && 'bg-neutral-100'}`}
                    />
                </div>
                {isEditDob && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsEditDob(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>

            <div className={'flex w-full items-center justify-center gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Address
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Enter your personal address
                    </Text>
                </div>
                <div className={'w-30 flex-auto'}>
                    <InputField
                        label={'Address'}
                        readonly={isEditAddress}
                        type={'address'}
                        id={'address'}
                        value={formData.address}
                        onChange={handleInputChange('address')}
                        input_classname={`${isEditAddress && 'bg-neutral-100'}`}
                    />
                </div>
                {isEditAddress && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsAddress(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>

            <div className={'flex w-full items-center justify-center gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Preferred Language
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        All content will appear in this language
                    </Text>
                </div>
                <div className={'mb-4 w-30 flex-auto'}>
                    <SelectField
                        label="Preferred Language"
                        id={'preferredLanguage'}
                        readonly={isEditLang}
                        onChange={handleInputChange('preferredLang')}
                        defaultOption={formData.preferredLang}
                        options={[
                            'Afrikaans',
                            'Albanian',
                            'Amharic',
                            'Arabic',
                            'Aragonese',
                            'Armenian',
                            'Asturian',
                            'Azerbaijani',
                            'Basque',
                            'Belarusian',
                            'Bengali',
                            'Bosnian',
                            'Breton',
                            'Bulgarian',
                            'Catalan',
                            'Central Kurdish',
                            'Chinese',
                            'Chinese (Hong Kong)',
                            'Chinese (Simplified)',
                            'Chinese (Traditional)',
                            'Corsican',
                            'Croatian',
                            'Czech',
                            'Danish',
                            'Dutch',
                            'English',
                            'English (Australia)',
                            'English (Canada)',
                            'English (India)',
                            'English (New Zealand)',
                            'English (South Africa)',
                            'English (United Kingdom)',
                            'English (United States)',
                            'Esperanto',
                            'Estonian',
                            'Faroese',
                            'Filipino',
                            'Finnish',
                            'French',
                            'French (Canada)',
                            'French (France)',
                            'French (Switzerland)',
                            'Galician',
                            'Georgian',
                            'German',
                            'German (Austria)',
                            'German (Germany)',
                            'German (Liechtenstein)',
                            'German (Switzerland)',
                            'Greek',
                            'Guarani',
                            'Gujarati',
                            'Hausa',
                            'Hawaiian',
                            'Hebrew',
                            'Hindi',
                            'Hungarian',
                            'Icelandic',
                            'Indonesian',
                            'Interlingua',
                            'Irish',
                            'Italian',
                            'Italian (Italy)',
                            'Italian (Switzerland)',
                            'Japanese',
                            'Kannada',
                            'Kazakh',
                            'Khmer',
                            'Korean',
                            'Kurdish',
                            'Kyrgyz',
                            'Lao',
                            'Latin',
                            'Latvian',
                            'Lingala',
                            'Lithuanian',
                            'Macedonian',
                            'Malay',
                            'Malayalam',
                            'Maltese',
                            'Marathi',
                            'Mongolian',
                            'Nepali',
                            'Norwegian',
                            'Norwegian Bokmål',
                            'Norwegian Nynorsk',
                            'Occitan',
                            'Oriya',
                            'Oromo',
                            'Pashto',
                            'Persian',
                            'Polish',
                            'Portuguese',
                            'Portuguese (Brazil)',
                            'Portuguese (Portugal)',
                            'Punjabi',
                            'Quechua',
                            'Romanian',
                            'Romanian (Moldova)',
                            'Romansh',
                            'Russian',
                            'Scottish Gaelic',
                            'Serbian',
                            'Serbo',
                            'Shona',
                            'Sindhi',
                            'Sinhala',
                            'Slovak',
                            'Slovenian',
                            'Somali',
                            'Southern Sotho',
                            'Spanish',
                            'Spanish (Argentina)',
                            'Spanish (Latin America)',
                            'Spanish (Mexico)',
                            'Spanish (Spain)',
                            'Spanish (United States)',
                            'Sundanese',
                            'Swahili',
                            'Swedish',
                            'Tajik',
                            'Tamil',
                            'Tatar',
                            'Telugu',
                            'Thai',
                            'Tigrinya',
                            'Tongan',
                            'Turkish',
                            'Turkmen',
                            'Twi',
                            'Ukrainian',
                            'Urdu',
                            'Uyghur',
                            'Uzbek',
                            'Vietnamese',
                            'Walloon',
                            'Welsh',
                            'Western Frisian',
                            'Xhosa',
                            'Yiddish',
                            'Yoruba',
                            'Zulu',
                        ]}
                    />
                </div>
                {isEditLang && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsEditLang(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>

            <Heading text={'Work Information'} />
            <hr className="mt-2 dark:border-neutral-700" />

            <div className={'flex w-full items-center justify-center gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Job Details
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Enter your job title and organization
                    </Text>
                </div>
                <div className={'flex w-30 flex-auto gap-4'}>
                    <InputField
                        label={'Job Title'}
                        readonly={isEditJob}
                        id={'job_title'}
                        value={formData.jobTitle}
                        type={'text'}
                        onChange={handleInputChange('jobTitle')}
                        classname={'w-1/2'}
                        input_classname={`${isEditJob && 'bg-neutral-100'}`}
                    />
                    <InputField
                        label={'Organization'}
                        readonly={isEditJob}
                        id={'organization'}
                        type={'text'}
                        value={formData.company}
                        onChange={handleInputChange('company')}
                        classname={'w-1/2'}
                        input_classname={`${isEditJob && 'bg-neutral-100'}`}
                    />
                </div>
                {isEditJob && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsEditJob(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>

            <div className={'flex w-full items-center justify-center gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Industry
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Enter your industry
                    </Text>
                </div>
                <div className={'flex w-30 flex-auto gap-4'}>
                    <InputField
                        label={'Industry'}
                        readonly={isEditIndustry}
                        id={'industry'}
                        type={'text'}
                        value={formData.industry}
                        onChange={handleInputChange('industry')}
                        classname={'w-full'}
                        input_classname={`${isEditIndustry && 'bg-neutral-100'}`}
                    />
                </div>
                {isEditIndustry && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsEditIndustry(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>

            <div className={'flex w-full items-center justify-center gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Experience
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Enter your experience
                    </Text>
                </div>
                <div className={'mb-4 flex w-30 flex-auto gap-4'}>
                    <InputField
                        label={'Experience'}
                        readonly={isEditExperience}
                        id={'experience'}
                        type={'text'}
                        value={formData.experience}
                        onChange={handleInputChange('experience')}
                        classname={'w-full'}
                        input_classname={`${isEditExperience && 'bg-neutral-100'}`}
                    />
                </div>
                {isEditExperience && (
                    <div
                        className={'mt-8 ml-4 flex-none'}
                        onClick={() => setIsEditExperience(false)}
                    >
                        <Text
                            classname={
                                'cursor-pointer transition duration-200 hover:text-blue-500 dark:text-neutral-100 dark:hover:text-blue-500'
                            }
                        >
                            Edit
                        </Text>
                    </div>
                )}
            </div>
            <div className={'flex w-full items-center justify-center gap-4'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Role
                    </Text>
                    <Text classname={'text-sm text-neutral-400'}>
                        Enter your role
                    </Text>
                </div>
                <div className={'mb-4 flex w-30 flex-auto gap-4'}>
                    <InputField
                        label={'Role'}
                        id={'role'}
                        type={'text'}
                        value={formData.roles?.map(role => role.name).join(', ') || 'No roles'}
                        classname={'w-full'}
                        input_classname={'bg-neutral-100'}
                        readonly={true}
                    />
                </div>
            </div>
        </div>
    );
};
