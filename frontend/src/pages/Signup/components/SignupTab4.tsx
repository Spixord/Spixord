import React, { ChangeEvent, useState } from 'react';
import InputField from '../../../components/InputField';
import { Button } from '../../../components/Button';
import {
    validateCompany,
    validateExperience,
    validateIndustry,
    validateJobTitle,
} from '../../../features/authentication/Validations';

interface SignupTab4Props {
    onPrevious: () => void;
    company: string;
    setCompany: (value: string) => void;
    job_title: string;
    setJobTitle: (value: string) => void;
    industry: string;
    setIndustry: (value: string) => void;
    experience: string;
    setExperience: (value: string) => void;
}

const SignupTab4: React.FC<SignupTab4Props> = ({
    onPrevious,
    company,
    setCompany,
    job_title,
    setJobTitle,
    industry,
    setIndustry,
    experience,
    setExperience,
}) => {
    const [companyError, setCompanyError] = useState<string>('');
    const [jobTitleError, setJobTitleError] = useState<string>('');
    const [industryError, setIndustryError] = useState<string>('');
    const [experienceError, setExperienceError] = useState<string>('');

    const handlePrevious3Click = (
        e: React.MouseEvent<HTMLButtonElement>
    ): void => {
        e.preventDefault();
        onPrevious();
    };

    return (
        <div>
            <div className="relative w-[24vw] max-md:w-[60vw] items-center justify-center">
                <InputField
                    label="Organization"
                    id={'organization'}
                    type="text"
                    placeholder="Enter your organization's name"
                    value={company}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        const newCompany = event.target.value;
                        setCompany(newCompany);
                        const err = validateCompany(newCompany);
                        setCompanyError(err);
                    }}
                    error={companyError}
                />

                <InputField
                    label="Job Title"
                    id={'jobTitle'}
                    type="text"
                    placeholder="Enter your job title"
                    value={job_title}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        const newJobTitle = event.target.value;
                        setJobTitle(newJobTitle);
                        const err = validateJobTitle(newJobTitle);
                        setJobTitleError(err);
                    }}
                    error={jobTitleError}
                />

                <InputField
                    label="Industry"
                    id={'industry'}
                    type="text"
                    placeholder="Enter your industry"
                    value={industry}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        const newIndustry = event.target.value;
                        setIndustry(newIndustry);
                        const err = validateIndustry(newIndustry);
                        setIndustryError(err);
                    }}
                    error={industryError}
                />

                <InputField
                    label="Years of Experience"
                    id={'experience'}
                    type="text"
                    placeholder="Enter a number"
                    value={experience}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        const newExperience = event.target.value;
                        setExperience(newExperience);
                        const err = validateExperience(newExperience);
                        setExperienceError(err);
                    }}
                    error={experienceError}
                />
            </div>
            <br />
            <div className={'w-[24vw] max-md:w-[60vw] flex justify-between'}>
                <Button
                    classname={'w-[11vw] max-md:w-[28vw]'}
                    text="Previous Step"
                    onClick={handlePrevious3Click}
                    isPreviousStep={true}
                />
            </div>
            <br />
        </div>
    );
};

export default SignupTab4;
