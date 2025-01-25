import React, { useState } from 'react';
import InputField from '../../../components/InputField';
import { Button } from '../../../components/Button';
import SelectField from '../../../components/SelectField';
import { validateLanguage } from '../../../features/authentication/Validations';
import { UserProfilePicture } from '../../../components/UserProfilePicture';
import { Text } from '../../../components/Text';
import { TextLink } from '../../../components/TextLink';
import { Heading } from '../../../components/Heading';
import Modal from '../../../components/Modal';
import CodeField from '../../../components/CodeField';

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
}

interface AccountDetailsProps {
    user: User;
}

export const AccountDetails: React.FC<AccountDetailsProps> = ({ user }) => {
    const [firstName, setFirstName] = useState<string>(user.firstName);
    const [lastName, setLastName] = useState<string>(user.lastName);
    const [email, setEmail] = useState<string>(user.email);
    const [dob, setDob] = useState<string>(user.dateOfBirth);
    const [gender, setGender] = useState<string>(user.gender);
    const [address, setAddress] = useState<string>(user.address);
    const [preferredLang, setPreferredLang] = useState<string>(
        user.preferredLang
    );
    const [organization, setOrganization] = useState<string>(user.company);
    const [jobTitle, setJobTitle] = useState<string>(user.jobTitle);
    const [industry, setIndustry] = useState<string>(user.industry);
    const [experience, setExperience] = useState<string>(user.experience);

    const [isEditName, setIsEditName] = useState<boolean>(true);
    const [isEditPersonal, setIsEditPersonal] = useState<boolean>(true);
    const [isEditWork, setIsEditWork] = useState<boolean>(true);
    const [isModalOpen, setModalOpen] = useState(false);
    const [verificationCode, setVerificationCode] = useState<string>('');

    const handleVerifyCode = () => {
        console.log('Verification Code:', verificationCode);
        setModalOpen(false);
    };

    return (
        <div
            className={
                'w-full px-12 py-8 max-h-[calc(100vh-160px)] overflow-y-auto'
            }
        >
            <div className={'flex justify-center mb-8'}>
                <UserProfilePicture
                    onClick={() => {}}
                    classname={'w-20 h-20 text-2xl flex-none'}
                    first_name={firstName}
                    last_name={lastName}
                    email={email}
                />
                <div className={'flex-auto pl-4'}>
                    <Text
                        classname={'font-bold text-2xl dark:text-neutral-100'}
                    >
                        {firstName} {lastName}
                    </Text>
                    <Text classname={'text-sm text-neutral-500'}>{email}</Text>
                    <TextLink href="/profile">View Profile</TextLink>
                </div>
            </div>
            <Heading text={'Basic Account Details'} />
            <hr className="mt-2 dark:border-neutral-700" />

            <div className={'flex justify-between items-center gap-4 w-full'}>
                <div className={'w-40 flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Full name
                    </Text>
                    <Text classname={'text-neutral-400 text-sm'}>
                        This will be displayed on your profile
                    </Text>
                </div>
                <div className={'w-30 flex flex-auto gap-4'}>
                    <InputField
                        type={'text'}
                        label={'First Name'}
                        readonly={isEditName}
                        id={'firstname'}
                        value={firstName}
                        onChange={(event) => {
                            const newFirstName = event.target.value;
                            setFirstName(newFirstName);
                        }}
                        classname={`w-1/2`}
                        input_classname={`${isEditName && 'bg-neutral-100'}`}
                    />

                    <InputField
                        type={'text'}
                        label={'Last Name'}
                        readonly={isEditName}
                        id={'lastname'}
                        value={lastName}
                        onChange={(event) => {
                            const newLastName = event.target.value;
                            setLastName(newLastName);
                        }}
                        classname={'w-1/2'}
                        input_classname={`${isEditName && 'bg-neutral-100'}`}
                    />
                </div>
                <div
                    className={'flex-none ml-4 mt-8'}
                    onClick={() => setIsEditName(false)}
                >
                    <Text
                        classname={
                            'cursor-pointer dark:text-neutral-100 hover:text-blue-500 transition duration-200'
                        }
                    >
                        Edit
                    </Text>
                </div>
            </div>
            <div className={'flex justify-between items-center gap-4 w-full'}>
                <div className={'flex-auto'}>
                    <Text classname={'font-bold dark:text-neutral-100'}>
                        Email
                    </Text>
                    <Text classname={'text-neutral-400 text-sm'}>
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
                        onChange={(event) => {
                            const newEmail = event.target.value;
                            setEmail(newEmail);
                        }}
                        classname={'w-full'}
                    />
                </div>
                <div className={'flex-none ml-4 mt-8'}>
                    <Text
                        classname={
                            'cursor-pointer dark:text-neutral-100 hover:text-blue-500 transition duration-200'
                        }
                        onClick={() => setModalOpen(true)}
                    >
                        Verify
                    </Text>
                    <Modal
                        isOpen={isModalOpen}
                        onClose={() => setModalOpen(false)}
                        title="Verify your Email"
                        size="twoxl"
                        backgroundClass={
                            'bg-gradient-to-b from-neutral-200 to-neutral-50 dark:from-neutral-900 dark:to-neutral-800'
                        }
                    >
                        <div className="p-4">
                            <Text classname={'mb-2 dark:text-neutral-100'}>
                                Enter the verification code sent to your email:
                            </Text>
                            {/*<InputField*/}
                            {/*    type="text"*/}
                            {/*    label="Verification Code"*/}
                            {/*    id="verification_code"*/}
                            {/*    value={verificationCode}*/}
                            {/*    onChange={(event) =>*/}
                            {/*        setVerificationCode(event.target.value)*/}
                            {/*    }*/}
                            {/*    classname={'w-full'}*/}
                            {/*/>*/}
                            <CodeField
                                onVerify={(event) =>
                                    setVerificationCode(event.target.value)
                                }
                            />
                            <div className="mt-4 flex justify-end">
                                <Button
                                    text="Verify"
                                    onClick={handleVerifyCode}
                                    classname={'bg-blue-500 text-white'}
                                />
                            </div>
                        </div>
                    </Modal>
                </div>
            </div>

            <div className={'mt-8 flex justify-between items-center'}>
                <h1 className={'text-xl font-bold dark:text-neutral-100'}>
                    Personal Information
                </h1>
                <div className={'flex justify-center items-center gap-4'}>
                    <p
                        className={`dark:text-neutral-100 hover:text-neutral-500 dark:hover:text-neutral-400 cursor-pointer transition-all duration-200 ${!isEditPersonal && 'hidden'}`}
                        onClick={() => {
                            setIsEditPersonal(!isEditPersonal);
                        }}
                    >
                        Edit
                    </p>
                    <Button onClick={() => {}} text={'Save'} />
                </div>
            </div>
            <hr className="mt-4 dark:border-neutral-700" />

            <div className={'flex justify-center items-center gap-4 w-full'}>
                <InputField
                    label={'Date of Birth'}
                    readonly={isEditPersonal}
                    id={'date_of_birth'}
                    type={'date'}
                    value={dob}
                    onChange={(event) => {
                        const newDob = event.target.value;
                        setDob(newDob);
                    }}
                    classname={`w-1/2`}
                    input_classname={`${isEditPersonal && 'bg-neutral-100'}`}
                />

                <SelectField
                    label={'Gender'}
                    readonly={isEditPersonal}
                    id={'gender'}
                    onChange={(event) => {
                        const newGender = event.target.value;
                        setGender(newGender);
                    }}
                    options={[
                        'Man',
                        'Woman',
                        'Transgender',
                        'Non-binary/non-conforming',
                        'Prefer not to respond',
                    ]}
                    defaultOption={gender}
                    classname={`w-1/2`}
                />
            </div>

            <InputField
                label={'Address'}
                readonly={isEditPersonal}
                type={'address'}
                id={'address'}
                value={address}
                onChange={(event) => {
                    const newAddress = event.target.value;
                    setAddress(newAddress);
                }}
                input_classname={`${isEditPersonal && 'bg-neutral-100'}`}
            />

            <SelectField
                label="Preferred Language"
                id={'preferredLanguage'}
                readonly={isEditPersonal}
                onChange={(event) => {
                    const newLang = event.target.value;
                    setPreferredLang(newLang);
                    const err = validateLanguage(newLang);
                    // Assuming validateLanguage sets an error if there's any
                }}
                defaultOption={preferredLang}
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

            <div className={'mt-8 flex justify-between items-center'}>
                <h1 className={'text-xl font-bold dark:text-neutral-100'}>
                    Work Information
                </h1>
                <div className={'flex justify-center items-center gap-4'}>
                    <p
                        className={`dark:text-neutral-100 hover:text-neutral-500 dark:hover:text-neutral-400 cursor-pointer transition-all duration-200 ${!isEditWork && 'hidden'}`}
                        onClick={() => {
                            setIsEditWork(!isEditWork);
                        }}
                    >
                        Edit
                    </p>
                    <Button onClick={() => {}} text={'Save'} />
                </div>
            </div>
            <hr className="mt-4 dark:border-neutral-700" />

            <div className={'flex justify-center items-center gap-4 w-full'}>
                <InputField
                    label={'Job Title'}
                    readonly={isEditWork}
                    id={'job_title'}
                    value={jobTitle}
                    type={'text'}
                    onChange={(event) => {
                        const newJob = event.target.value;
                        setJobTitle(newJob);
                    }}
                    classname={'w-1/2'}
                    input_classname={`${isEditWork && 'bg-neutral-100'}`}
                />
                <InputField
                    label={'Organization'}
                    readonly={isEditWork}
                    id={'organization'}
                    type={'text'}
                    value={organization}
                    onChange={(event) => {
                        const newOrg = event.target.value;
                        setOrganization(newOrg);
                    }}
                    classname={'w-1/2'}
                    input_classname={`${isEditWork && 'bg-neutral-100'}`}
                />
            </div>

            <InputField
                label={'Industry'}
                readonly={isEditWork}
                id={'industry'}
                type={'text'}
                value={industry}
                onChange={(event) => {
                    const newIndustry = event.target.value;
                    setIndustry(newIndustry);
                }}
                input_classname={`${isEditWork && 'bg-neutral-100'}`}
            />
            <InputField
                label={'Experience'}
                readonly={isEditWork}
                id={'experience'}
                type={'text'}
                value={experience}
                onChange={(event) => {
                    const newExp = event.target.value;
                    setExperience(newExp);
                }}
                input_classname={`${isEditWork && 'bg-neutral-100'}`}
            />
        </div>
    );
};
