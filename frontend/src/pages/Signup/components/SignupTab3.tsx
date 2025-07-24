import React, { useState } from 'react';
import InputField from '@components/InputField';
import { Button } from '@components/Button';
import SelectField from '@components/SelectField';
import {
    validateAddress,
    validateDate,
    validateGender,
    validateLanguage,
} from '@features/authentication/Validations';

interface SignupTab3Props {
    onPrevious: () => void;
    onContinue: () => void;
    date: string;
    setDate: (date: string) => void;
    gender: string;
    setGender: (gender: string) => void;
    address: string;
    setAddress: (address: string) => void;
    preferred_lang: string;
    setLanguage: (language: string) => void;
}

const SignupTab3: React.FC<SignupTab3Props> = ({
    onPrevious,
    onContinue,
    date,
    setDate,
    gender,
    setGender,
    address,
    setAddress,
    preferred_lang,
    setLanguage,
}) => {
    const [dateError, setDateError] = useState<string>('');
    const [genderError, setGenderError] = useState<string>('');
    const [addressError, setAddressError] = useState<string>('');
    const [languageError, setLanguageError] = useState<string>('');

    const handlePrevious2Click = () => {
        onPrevious();
    };

    const handleContinue3Click = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        console.log('Current gender:', gender);
        console.log('Current preferred_lang:', preferred_lang);
        const err1 = validateDate(date);
        const err2 = validateGender(gender);
        const err3 = validateAddress(address);
        const err4 = validateLanguage(preferred_lang);

        setDateError(err1);
        setGenderError(err2);
        setAddressError(err3);
        setLanguageError(err4);

        if (err1 === '' && err2 === '' && err3 === '' && err4 === '') {
            onContinue();
        }
    };

    return (
        <div>
            <div className="relative w-[24vw] items-center justify-center max-md:w-[60vw]">
                <InputField
                    label="Date of Birth"
                    id={'date'}
                    type={'date'}
                    value={date}
                    onChange={(event) => {
                        const newDate = event.target.value;
                        setDate(newDate);
                        const err = validateDate(newDate);
                        setDateError(err);
                    }}
                    error={dateError}
                />

                <SelectField
                    label="Gender"
                    id={'gender'}
                    value={gender}
                    onChange={(event) => {
                        const newGender = event.target.value;
                        setGender(newGender);
                        const err = validateGender(newGender);
                        setGenderError(err);
                    }}
                    error={genderError}
                    options={[
                        'Man',
                        'Woman',
                        'Transgender',
                        'Non-binary/non-conforming',
                        'Prefer not to respond',
                    ]}
                />

                <InputField
                    label="Permanent Address"
                    id={'address'}
                    type="text"
                    placeholder="Enter your permanent address"
                    value={address}
                    onChange={(event) => {
                        const newAddress = event.target.value;
                        setAddress(newAddress);
                        const err = validateAddress(newAddress);
                        setAddressError(err);
                    }}
                    error={addressError}
                />

                <SelectField
                    label="Preferred Language"
                    id={'preferredLanguage'}
                    value={preferred_lang}
                    onChange={(event) => {
                        const newLang = event.target.value;
                        setLanguage(newLang);
                        const err = validateLanguage(newLang);
                        setLanguageError(err);
                    }}
                    error={languageError}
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
            <br />
            <div className="flex w-[24vw] justify-between max-md:w-[60vw]">
                <Button
                    classname="btn w-[11vw] max-md:w-[28vw]"
                    text="Previous Step"
                    type="button"
                    onClick={handlePrevious2Click}
                    isPreviousStep={true}
                />
                <Button
                    classname="btn w-[11vw] max-md:w-[28vw]"
                    text="Next Step"
                    type="button"
                    onClick={handleContinue3Click}
                    isForwardStep={true}
                />
            </div>
        </div>
    );
};

export default SignupTab3;
