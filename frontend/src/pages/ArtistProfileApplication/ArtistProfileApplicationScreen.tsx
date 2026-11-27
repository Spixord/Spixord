import React, { useState } from 'react';
import { MegaMenu } from '@layouts/MegaMenu';
import { Heading } from '@components/Heading';
import backgroundImg from '@assets/img/background.jpg';
import InputField from '@components/InputField';
import PhoneField from '@components/PhoneField';
import { FileUpload } from '@components/FileUpload';
import { Button } from '@components/Button';
import { generatePresignedUploadUrl } from '@graphql/mutations/GeneratePresignedUploadUrlMutation';
import SocialMediaLinks from '@components/SocialMediaLinks';
import { submitArtistRoleApplication } from '@graphql/mutations/SubmitArtistRoleApplicationMutation';
import { GeneratePresignedUploadUrlMutation } from '@graphql/mutations/__generated__/GeneratePresignedUploadUrlMutation.graphql';
import { SubmitArtistRoleApplicationMutation } from '@graphql/mutations/__generated__/SubmitArtistRoleApplicationMutation.graphql';
import {
    validateDescription,
    validateEmail,
    validateExperience,
    validateLegalName,
    validatePhone,
    validatePortfolio,
    validateSpecialization,
} from '@features/applications/Validations';
import { useSnackbar } from 'notistack';
import { useAuthStore } from '@stores/authStore';

const ArtistProfileApplicationScreen = () => {
    const [currentStep, setCurrentStep] = useState(1);
    const { enqueueSnackbar } = useSnackbar();

    const user = useAuthStore((state) => state.user);

    const [legalName, setLegalName] = useState('');
    const [email] = useState(user?.email);
    const [phone, setPhone] = useState('');
    const [portfolio, setPortfolio] = useState('');
    const [experience, setExperience] = useState('');
    const [specialization, setSpecialization] = useState('');
    const [description, setDescription] = useState('');

    const [govIdUrl, setGovIdUrl] = useState<string | null>(null);
    const [disclosure1, setDisclosure1] = useState(false);
    const [disclosure2, setDisclosure2] = useState(false);

    const [socialMediaLinks, setSocialMediaLinks] = useState<string[]>([]);

    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const validateStep1 = (): boolean => {
        const newErrors: { [key: string]: string } = {};
        newErrors.legalName = validateLegalName(legalName);
        newErrors.email = validateEmail(email ?? '');
        newErrors.phone = validatePhone(phone);
        newErrors.portfolio = validatePortfolio(portfolio);
        newErrors.experience = validateExperience(experience);
        newErrors.specialization = validateSpecialization(specialization);
        newErrors.description = validateDescription(description);

        Object.keys(newErrors).forEach(
            (key) => !newErrors[key] && delete newErrors[key]
        );
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const validateSocialMediaLinks = (): boolean => {
        if (!socialMediaLinks || socialMediaLinks.length === 0) {
            return false;
        }

        for (const link of socialMediaLinks) {
            if (!link || link.trim() === '') {
                return false;
            }
        }
        return true;
    };

    function generatePresignedUploadUrlPromise(input: {
        fileName: string;
        fileType: string;
    }): Promise<GeneratePresignedUploadUrlMutation['response']> {
        return new Promise((resolve, reject) => {
            generatePresignedUploadUrl(
                input,
                (response) => resolve(response),
                (error) => reject(error)
            );
        });
    }

    const handleFileUpload = async (
        file: File,
        updateProgress: (progress: number) => void
    ): Promise<string> => {
        try {
            const response = await generatePresignedUploadUrlPromise({
                fileName: file.name,
                fileType: file.type,
            });
            const presignedResponse = response.generatePresignedUploadUrl;
            if (!presignedResponse?.uploadUrl || !presignedResponse?.fileKey) {
                throw new Error('Invalid presigned URL response');
            }
            await uploadToS3(file, presignedResponse.uploadUrl, updateProgress);
            return presignedResponse.fileKey;
        } catch (error) {
            console.error('Upload error:', error);
            throw new Error('File upload failed.');
        }
    };

    const uploadToS3 = (
        file: File,
        uploadUrl: string,
        updateProgress: (progress: number) => void
    ) => {
        return new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('PUT', uploadUrl, true);
            xhr.setRequestHeader('Content-Type', file.type);
            xhr.upload.onprogress = (event) => {
                if (event.lengthComputable) {
                    const percentComplete = Math.round(
                        (event.loaded / event.total) * 100
                    );
                    updateProgress(percentComplete);
                }
            };
            xhr.onload = () =>
                xhr.status === 200
                    ? resolve()
                    : reject(new Error(`Upload failed: ${xhr.status}`));
            xhr.onerror = () => reject(new Error('Upload error'));
            xhr.send(file);
        });
    };

    const handleUploadComplete = (fileUrl: string) => {
        setGovIdUrl(fileUrl);
    };

    const handleNext = () => {
        if (currentStep === 1) {
            if (!validateStep1()) {
                enqueueSnackbar(
                    'Please correct the errors before proceeding.',
                    { variant: 'error' }
                );
                return;
            }

            if (!validateSocialMediaLinks()) {
                enqueueSnackbar(
                    'Please add at least one valid social media link.',
                    { variant: 'error' }
                );
                return;
            }
            setCurrentStep(2);
        } else if (currentStep === 2) {
            if (!govIdUrl) {
                enqueueSnackbar('Please upload your government ID.', {
                    variant: 'error',
                });
                return;
            }
            if (!disclosure1 || !disclosure2) {
                enqueueSnackbar('Please accept all disclosure statements.', {
                    variant: 'error',
                });
                return;
            }
            setCurrentStep(3);
        }
    };

    const handlePrev = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleSubmit = () => {
        if (!validateStep1()) {
            enqueueSnackbar('Please correct the errors before submitting.', {
                variant: 'success',
            });
            return;
        }

        const input = {
            contactNumber: phone,
            description,
            email: email ?? '',
            experienceYears: Number(experience),
            governmentIdKey: govIdUrl!,
            legalName,
            portfolioLink: portfolio,
            socialMediaLinks,
            specialization,
            clientMutationId: 'artist_application_' + new Date().getTime(),
        };

        submitArtistRoleApplication(
            input,
            (response: SubmitArtistRoleApplicationMutation['response']) => {
                const result = response.submitArtistRoleApplication;
                if (result?.success) {
                    enqueueSnackbar('Application submitted successfully!', {
                        variant: 'success',
                    });
                } else {
                    enqueueSnackbar(
                        'There was an error processing your application: ' +
                            result?.error,
                        {
                            variant: 'error',
                        }
                    );
                }
            },
            (error: Error) => {
                console.error('Submission error:', error);
                enqueueSnackbar('Submission failed. Please try again.', {
                    variant: 'error',
                });
            }
        );
    };

    // Handlers to update state and clear errors on change
    const handleLegalNameChange = (value: string) => {
        setLegalName(value);
        setErrors((prev) => ({ ...prev, legalName: validateLegalName(value) }));
    };

    const handlePhoneChange = (value: string) => {
        setPhone(value);
        setErrors((prev) => ({ ...prev, phone: validatePhone(value) }));
    };

    const handlePortfolioChange = (value: string) => {
        setPortfolio(value);
        setErrors((prev) => ({ ...prev, portfolio: validatePortfolio(value) }));
    };

    const handleExperienceChange = (value: string) => {
        setExperience(value);
        setErrors((prev) => ({
            ...prev,
            experience: validateExperience(value),
        }));
    };

    const handleSpecializationChange = (value: string) => {
        setSpecialization(value);
        setErrors((prev) => ({
            ...prev,
            specialization: validateSpecialization(value),
        }));
    };

    const handleDescriptionChange = (value: string) => {
        setDescription(value);
        setErrors((prev) => ({
            ...prev,
            description: validateDescription(value),
        }));
    };

    const renderStepper = () => {
        const steps = [
            { number: 1, label: 'Personal Info' },
            { number: 2, label: 'Documents' },
            { number: 3, label: 'Confirmation' },
        ];
        return (
            <ol className="mt-8 w-full items-center space-y-4 lg:flex lg:space-y-0 lg:space-x-8">
                {steps.map((step) => (
                    <li key={step.number} className="flex-1">
                        <div
                            className={`${
                                currentStep === step.number
                                    ? 'border-blue-500 dark:border-blue-600'
                                    : 'dark:border-neutral-700'
                            } flex flex-col border-t-0 border-l-2 border-solid pt-0 pl-4 font-medium lg:border-t-2 lg:border-l-0 lg:pt-4 lg:pl-0`}
                        >
                            <span
                                className={`text-sm ${
                                    currentStep === step.number
                                        ? 'text-blue-500 dark:text-blue-600'
                                        : 'text-neutral-500'
                                } lg:text-base`}
                            >
                                Step {step.number}
                            </span>
                            <h4 className="text-base font-bold text-neutral-900 lg:text-lg dark:text-neutral-100">
                                {step.label}
                            </h4>
                        </div>
                    </li>
                ))}
            </ol>
        );
    };

    const renderStepContent = () => {
        switch (currentStep) {
            case 1:
                return (
                    <>
                        <div className="mt-8 flex w-full flex-col rounded-lg bg-white px-10 py-4 pb-10 shadow-md dark:bg-neutral-900">
                            <Heading
                                text="Legal Information"
                                className="my-4"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-neutral-300 dark:border-neutral-600" />

                            <InputField
                                type="text"
                                id="legalname"
                                label="Legal Name"
                                value={legalName}
                                placeholder="John Doe"
                                className="mt-4"
                                onChange={(e) =>
                                    handleLegalNameChange(e.target.value)
                                }
                                error={errors.legalName}
                            />
                            <InputField
                                type="text"
                                id="email"
                                label="Email Address"
                                value={email}
                                readOnly={true}
                                error={errors.email}
                            />
                            <PhoneField
                                phoneContainerClassName="custom-phone-container"
                                phoneInputClassName="custom-phone-input"
                                countrySelectorClassName="custom-country-selector"
                                dropdownClassName="custom-dropdown"
                                value={phone}
                                label="Phone Number"
                                onChange={handlePhoneChange}
                                error={errors.phone}
                            />
                        </div>

                        <div className="mt-8 flex w-full flex-col rounded-lg bg-white px-10 py-4 pb-10 shadow-md dark:bg-neutral-900">
                            <Heading
                                text="Social Information"
                                className="my-4"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-neutral-300 dark:border-neutral-600" />
                            <SocialMediaLinks
                                onChange={(links: string[]) =>
                                    setSocialMediaLinks(links)
                                }
                                initialLinks={socialMediaLinks}
                            />
                        </div>

                        <div className="mt-8 flex w-full flex-col rounded-lg bg-white px-10 py-4 pb-10 shadow-md dark:bg-neutral-900">
                            <Heading
                                text="Professional Information"
                                className="my-4"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-neutral-300 dark:border-neutral-600" />

                            <InputField
                                type="text"
                                id="portfolio"
                                label="Portfolio Link"
                                placeholder="https://example.com"
                                value={portfolio}
                                className="mt-4"
                                onChange={(e) =>
                                    handlePortfolioChange(e.target.value)
                                }
                                error={errors.portfolio}
                            />
                            <InputField
                                type="text"
                                id="experience"
                                label="Years of Experience"
                                placeholder={'10'}
                                value={experience}
                                onChange={(e) =>
                                    handleExperienceChange(e.target.value)
                                }
                                error={errors.experience}
                            />
                            <InputField
                                type="text"
                                id="specialization"
                                label="Specialization"
                                value={specialization}
                                onChange={(e) =>
                                    handleSpecializationChange(e.target.value)
                                }
                                error={errors.specialization}
                            />
                            <InputField
                                type="text"
                                id="description"
                                label="Description"
                                value={description}
                                onChange={(e) =>
                                    handleDescriptionChange(e.target.value)
                                }
                                error={errors.description}
                            />
                        </div>

                        <div className="my-8 flex w-full justify-end">
                            <Button
                                isForwardStep={true}
                                classname="w-1/4"
                                onClick={handleNext}
                                text="Next"
                            />
                        </div>
                    </>
                );
            case 2:
                return (
                    <>
                        <div className="mt-8 flex w-full flex-col rounded-lg bg-white px-10 pt-8 pb-10 shadow-md dark:bg-neutral-900">
                            <Heading
                                text="Documents"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-neutral-300 dark:border-neutral-600" />

                            <FileUpload
                                label="Upload your Government ID"
                                accept="image/*,application/pdf"
                                onUpload={handleFileUpload}
                                onComplete={handleUploadComplete}
                            />
                            {errors.govIdUrl && (
                                <p className="mt-2 text-red-500">
                                    {errors.govIdUrl}
                                </p>
                            )}

                            <div className="mt-6">
                                <div className="flex items-center">
                                    <input
                                        type="checkbox"
                                        id="disclosure1"
                                        checked={disclosure1}
                                        onChange={(e) =>
                                            setDisclosure1(e.target.checked)
                                        }
                                        className="mr-2"
                                    />
                                    <label
                                        htmlFor="disclosure1"
                                        className="text-sm text-gray-700 dark:text-gray-300"
                                    >
                                        I confirm that the information provided
                                        is true and accurate.
                                    </label>
                                </div>
                                <div className="mt-2 flex items-center">
                                    <input
                                        type="checkbox"
                                        id="disclosure2"
                                        checked={disclosure2}
                                        onChange={(e) =>
                                            setDisclosure2(e.target.checked)
                                        }
                                        className="mr-2"
                                    />
                                    <label
                                        htmlFor="disclosure2"
                                        className="text-sm text-gray-700 dark:text-gray-300"
                                    >
                                        I agree to the terms and conditions.
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="my-8 flex w-full justify-between">
                            <Button
                                isPreviousStep={true}
                                classname="w-1/4"
                                onClick={handlePrev}
                                text="Back"
                            />
                            <Button
                                classname="w-1/4"
                                onClick={handleNext}
                                text="Next"
                            />
                        </div>
                    </>
                );
            case 3:
                return (
                    <>
                        <div className="mt-8 flex w-full flex-col rounded-lg bg-white px-10 pt-8 pb-10 shadow-md dark:bg-neutral-900">
                            <Heading
                                text="Confirmation"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-neutral-300 dark:border-neutral-600" />

                            <div className="mt-4 space-y-2">
                                <p>
                                    <strong>Legal Name:</strong> {legalName}
                                </p>
                                <p>
                                    <strong>Email:</strong> {email}
                                </p>
                                <p>
                                    <strong>Phone:</strong> {phone}
                                </p>
                                <p>
                                    <strong>Portfolio:</strong> {portfolio}
                                </p>
                                <p>
                                    <strong>Social Media Links:</strong>{' '}
                                    {socialMediaLinks}
                                </p>
                                <p>
                                    <strong>Experience:</strong> {experience}
                                </p>
                                <p>
                                    <strong>Specialization:</strong>{' '}
                                    {specialization}
                                </p>
                                <p>
                                    <strong>Description:</strong> {description}
                                </p>
                                <p>
                                    <strong>Government ID Uploaded:</strong>{' '}
                                    {govIdUrl ? 'Yes' : 'No'}
                                </p>
                            </div>
                        </div>
                        <div className="my-8 flex w-full justify-between">
                            <Button
                                isPreviousStep={true}
                                classname="w-1/4"
                                onClick={handlePrev}
                                text="Back"
                            />
                            <Button
                                classname="w-1/4"
                                onClick={handleSubmit}
                                text="Submit"
                            />
                        </div>
                    </>
                );
            default:
                return null;
        }
    };

    return (
        <div className="w-full overflow-x-hidden">
            <MegaMenu classname="z-10" />
            <div className="flex items-center justify-center bg-neutral-100 dark:bg-neutral-950">
                <div className="mt-16 flex w-1/2 flex-col items-center justify-center max-md:w-4/5">
                    <div
                        className="flex w-full items-center justify-center rounded-xl py-20"
                        style={{
                            backgroundImage: `url(${backgroundImg})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                        }}
                    >
                        <Heading
                            text="Artist Profile Application"
                            className="text-center"
                            level={1}
                            variant={'page'}
                        />
                    </div>

                    {renderStepper()}
                    {renderStepContent()}
                </div>
            </div>
        </div>
    );
};

export default ArtistProfileApplicationScreen;
