import React, { Suspense, useState } from 'react';
import { MegaMenu } from '@layouts/MegaMenu';
import { Heading } from '@components/Heading';
import { Text } from '@components/Text';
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
import { useLazyLoadQuery } from 'react-relay';
import { MyArtistApplicationQuery as MyArtistApplicationQueryType } from '@graphql/queries/__generated__/MyArtistApplicationQuery.graphql';
import { MyArtistApplicationQuery } from '@graphql/queries/MyArtistApplicationQuery';
import { hasRole } from '@utils/authUtils';

type PreviousApplication = NonNullable<
    MyArtistApplicationQueryType['response']['myArtistApplication']
>;

const parseLinks = (value: unknown): string[] =>
    typeof value === 'string'
        ? JSON.parse(value)
        : Array.isArray(value)
          ? value
          : [];

const ArtistApplicationForm = ({
    onSubmitted,
    previous,
}: {
    onSubmitted: () => void;
    previous: PreviousApplication | null;
}) => {
    const [currentStep, setCurrentStep] = useState(1);
    const { enqueueSnackbar } = useSnackbar();

    const user = useAuthStore((state) => state.user);

    const [legalName, setLegalName] = useState(previous?.legalName ?? '');
    const [email] = useState(user?.email);
    const [phone, setPhone] = useState(previous?.contactNumber ?? '');
    const [portfolio, setPortfolio] = useState(previous?.portfolioLink ?? '');
    const [experience, setExperience] = useState(
        previous ? String(previous.experienceYears) : ''
    );
    const [specialization, setSpecialization] = useState(
        previous?.specialization ?? ''
    );
    const [description, setDescription] = useState(previous?.description ?? '');

    const [govIdUrl, setGovIdUrl] = useState<string | null>(null);

    type UploadedFileDetails = Pick<File, 'name' | 'type' | 'size'>;
    const [govIdFile, setGovIdFile] = useState<UploadedFileDetails | null>(
        null
    );

    const [disclosure1, setDisclosure1] = useState(false);
    const [disclosure2, setDisclosure2] = useState(false);

    const [socialMediaLinks, setSocialMediaLinks] = useState<string[]>(
        parseLinks(previous?.socialMediaLinks)
    );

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

    const handleRemoveGovId = () => {
        setGovIdUrl(null);
        setGovIdFile(null);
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

    const handleUploadComplete = (fileUrl: string, file: File) => {
        setGovIdUrl(fileUrl);
        setGovIdFile({
            name: file.name,
            type: file.type,
            size: file.size,
        });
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
                variant: 'error',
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
                    onSubmitted();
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
            <nav aria-label="Application progress" className="mt-8 w-full">
                <ol className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
                    {steps.map((step) => {
                        const isActive = currentStep === step.number;
                        const isCompleted = currentStep > step.number;

                        return (
                            <li
                                key={step.number}
                                aria-current={isActive ? 'step' : undefined}
                                className={`flex flex-col border-l-2 pl-4 sm:border-t-2 sm:border-l-0 sm:pt-4 sm:pl-0 ${
                                    isActive || isCompleted
                                        ? 'border-primary'
                                        : 'border-border'
                                }`}
                            >
                                <Text
                                    size="xs"
                                    weight="semibold"
                                    color={
                                        isActive || isCompleted
                                            ? 'primary'
                                            : 'muted'
                                    }
                                    className="tracking-wide uppercase"
                                >
                                    Step {step.number}
                                </Text>

                                <Heading
                                    text={step.label}
                                    level={4}
                                    variant="card"
                                    tone={isActive ? 'brand' : 'default'}
                                    className="mt-1"
                                />
                            </li>
                        );
                    })}
                </ol>
            </nav>
        );
    };

    const renderStepContent = () => {
        switch (currentStep) {
            case 1:
                return (
                    <>
                        {previous && (
                            <div className="spx-card mt-8 flex w-full flex-col border border-danger px-6 py-6 sm:px-10">
                                <Heading
                                    text="Previous application rejected"
                                    level={3}
                                    variant="card"
                                />
                                <Text
                                    size="sm"
                                    color="muted"
                                    className="mt-2 whitespace-pre-wrap"
                                >
                                    {previous.reviewNote ||
                                        'No reason was provided. Review your details and resubmit.'}
                                </Text>
                            </div>
                        )}
                        <div className="spx-card mt-8 flex w-full flex-col px-6 py-6 sm:px-10 sm:py-8">
                            <Heading
                                text="Legal Information"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-border" />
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
                                id={'phone'}
                            />
                        </div>

                        <div className="spx-card mt-8 flex w-full flex-col px-6 py-6 sm:px-10 sm:py-8">
                            <Heading
                                text="Social Information"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-border" />
                            <SocialMediaLinks
                                onChange={(links: string[]) =>
                                    setSocialMediaLinks(links)
                                }
                                initialLinks={socialMediaLinks}
                            />
                        </div>

                        <div className="spx-card mt-8 flex w-full flex-col px-6 py-6 sm:px-10 sm:py-8">
                            <Heading
                                text="Professional Information"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-border" />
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
                                type="number"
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
                                className="w-1/4"
                                onClick={handleNext}
                                text="Next"
                            />
                        </div>
                    </>
                );
            case 2:
                return (
                    <>
                        <div className="spx-card mt-8 flex w-full flex-col px-6 py-6 sm:px-10 sm:py-8">
                            <Heading
                                text="Documents"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-border" />

                            <FileUpload
                                label="Upload your Government ID"
                                accept="image/*,application/pdf"
                                onUpload={handleFileUpload}
                                onComplete={handleUploadComplete}
                                uploadedFile={govIdFile}
                                onRemove={handleRemoveGovId}
                            />
                            {errors.govIdUrl && (
                                <p className="mt-2 text-sm text-danger">
                                    {errors.govIdUrl}
                                </p>
                            )}

                            <div className="mt-6 space-y-4">
                                <label className="flex cursor-pointer items-start gap-3">
                                    <input
                                        type="checkbox"
                                        id="disclosure1"
                                        checked={disclosure1}
                                        onChange={(e) =>
                                            setDisclosure1(e.target.checked)
                                        }
                                        className="mt-0.5 size-4 shrink-0 rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                                    />

                                    <Text size="sm" color="default">
                                        I confirm that the information provided
                                        is true and accurate.
                                    </Text>
                                </label>

                                <label className="flex cursor-pointer items-start gap-3">
                                    <input
                                        type="checkbox"
                                        id="disclosure2"
                                        checked={disclosure2}
                                        onChange={(e) =>
                                            setDisclosure2(e.target.checked)
                                        }
                                        className="mt-0.5 size-4 shrink-0 rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                                    />

                                    <Text size="sm" color="default">
                                        I agree to the terms and conditions.
                                    </Text>
                                </label>
                            </div>
                        </div>

                        <div className="my-8 flex w-full justify-between">
                            <Button
                                isPreviousStep={true}
                                className="w-1/4"
                                onClick={handlePrev}
                                text="Back"
                            />
                            <Button
                                className="w-1/4"
                                onClick={handleNext}
                                text="Next"
                            />
                        </div>
                    </>
                );
            case 3:
                return (
                    <>
                        <div className="spx-card mt-8 flex w-full flex-col px-6 py-6 sm:px-10 sm:py-8">
                            <Heading
                                text="Confirmation"
                                level={2}
                                variant={'section'}
                            />
                            <hr className="border-border" />
                            <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                                <div>
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Legal Name
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            weight="medium"
                                            className="mt-1 wrap-break-word"
                                        >
                                            {legalName}
                                        </Text>
                                    </dd>
                                </div>

                                <div>
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Email Address
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            weight="medium"
                                            className="mt-1 wrap-break-word"
                                        >
                                            {email}
                                        </Text>
                                    </dd>
                                </div>

                                <div>
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Phone Number
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            weight="medium"
                                            className="mt-1"
                                        >
                                            {phone}
                                        </Text>
                                    </dd>
                                </div>

                                <div>
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Portfolio
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            weight="medium"
                                            className="mt-1 break-all"
                                        >
                                            {portfolio}
                                        </Text>
                                    </dd>
                                </div>

                                <div>
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Experience
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            weight="medium"
                                            className="mt-1"
                                        >
                                            {experience} years
                                        </Text>
                                    </dd>
                                </div>

                                <div>
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Specialization
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            weight="medium"
                                            className="mt-1"
                                        >
                                            {specialization}
                                        </Text>
                                    </dd>
                                </div>

                                <div className="sm:col-span-2">
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Social Media Links
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            className="mt-1 wrap-break-word"
                                        >
                                            {socialMediaLinks.join(', ')}
                                        </Text>
                                    </dd>
                                </div>

                                <div className="sm:col-span-2">
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Description
                                        </Text>
                                    </dt>
                                    <dd>
                                        <Text
                                            size="sm"
                                            className="mt-1 wrap-break-word whitespace-pre-wrap"
                                        >
                                            {description}
                                        </Text>
                                    </dd>
                                </div>

                                <div className="border-t border-border pt-4 sm:col-span-2">
                                    <dt>
                                        <Text
                                            size="xs"
                                            weight="medium"
                                            color="muted"
                                        >
                                            Government ID
                                        </Text>
                                    </dt>
                                    <dd className="mt-1">
                                        <Text
                                            size="sm"
                                            weight="semibold"
                                            color={
                                                govIdUrl ? 'success' : 'danger'
                                            }
                                        >
                                            {govIdUrl
                                                ? 'Uploaded'
                                                : 'Not uploaded'}
                                        </Text>
                                    </dd>
                                </div>
                            </dl>
                        </div>
                        <div className="my-8 flex w-full justify-between">
                            <Button
                                isPreviousStep={true}
                                className="w-1/4"
                                onClick={handlePrev}
                                text="Back"
                            />
                            <Button
                                className="w-1/4"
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
        <div className="w-full overflow-x-hidden bg-background text-foreground">
            <MegaMenu />

            <main className="flex min-h-[calc(100vh-4rem)] justify-center bg-background px-4 pb-16 sm:px-6">
                <div className="mt-8 flex w-full max-w-3xl flex-col items-center sm:mt-12">
                    {/* Page Banner */}
                    <div
                        className="relative isolate flex w-full items-center justify-center overflow-hidden rounded-panel border border-border bg-surface-muted px-6 py-14 text-center sm:py-20"
                        style={{
                            backgroundImage: `url(${backgroundImg})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                        }}
                    >
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 z-0 backdrop-blur-lg"
                        />

                        <div className="relative z-10">
                            <Heading
                                text="Artist Profile Application"
                                className="text-center text-neutral-100"
                                level={1}
                                variant="page"
                            />
                        </div>
                    </div>

                    {renderStepper()}
                    {renderStepContent()}
                </div>
            </main>
        </div>
    );
};

const ApplicationNotice = ({
    title,
    message,
}: {
    title: string;
    message: string;
}) => (
    <div className="w-full overflow-x-hidden bg-background text-foreground">
        <MegaMenu />
        <main className="flex min-h-[calc(100vh-4rem)] justify-center bg-background px-4 pb-16 sm:px-6">
            <div className="spx-card mt-12 flex w-full max-w-3xl flex-col px-6 py-8 sm:px-10">
                <Heading text={title} level={2} variant="section" />
                <Text size="sm" color="muted" className="mt-2">
                    {message}
                </Text>
            </div>
        </main>
    </div>
);

const ApplicationGate = () => {
    const user = useAuthStore((state) => state.user);
    const [submitted, setSubmitted] = useState(false);
    const data = useLazyLoadQuery<MyArtistApplicationQueryType>(
        MyArtistApplicationQuery,
        {},
        { fetchPolicy: 'network-only' }
    );

    const status = submitted ? 'PENDING' : data.myArtistApplication?.status;

    if (hasRole(user, 'ARTIST') || status === 'APPROVED') {
        return (
            <ApplicationNotice
                title="You're already an artist"
                message="Your artist profile is active."
            />
        );
    }
    if (status === 'PENDING') {
        return (
            <ApplicationNotice
                title="Application under review"
                message="We'll notify you once a decision is made."
            />
        );
    }
    // No application yet, or the latest one was REJECTED: show the form
    return (
        <ArtistApplicationForm
            onSubmitted={() => setSubmitted(true)}
            previous={
                status === 'REJECTED'
                    ? (data.myArtistApplication ?? null)
                    : null
            }
        />
    );
};

const ArtistProfileApplicationScreen = () => (
    <Suspense fallback={null}>
        <ApplicationGate />
    </Suspense>
);

export default ArtistProfileApplicationScreen;
