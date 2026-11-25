import React, { useEffect, useState } from 'react';
import InputField from './InputField';
import { Button } from './Button';
import Cross from '../assets/svg/cross';

interface SocialMediaLinksProps {
    onChange?: (links: string[]) => void;
    initialLinks?: string[];
}

const SocialMediaLinks: React.FC<SocialMediaLinksProps> = ({
    onChange,
    initialLinks = [],
}) => {
    const getInitialLinks = () => {
        if (initialLinks.length === 0) {
            return [''];
        }
        return initialLinks;
    };

    const [links, setLinks] = useState<string[]>(getInitialLinks());

    useEffect(() => {
        if (initialLinks.length > 0) {
            setLinks(initialLinks);
        }
    }, [initialLinks]);

    const [errors, setErrors] = useState<{
        [key: number]: string | undefined;
    }>({});

    const updateLinks = (newLinks: string[]) => {
        setLinks(newLinks);
        if (onChange) {
            onChange(newLinks);
        }
    };

    const validateLink = (link: string): string | undefined => {
        if (link.trim() === '') {
            return 'URL is required';
        } else if (
            !link.startsWith('http://') &&
            !link.startsWith('https://')
        ) {
            return 'URL should start with http:// or https://';
        }
        return undefined;
    };

    const handleAddLink = () => {
        if (links.length >= 10) return;
        updateLinks([...links, '']);
    };

    const handleRemoveLink = (index: number) => {
        if (links.length === 1) return;
        const newLinks = links.filter((_, i) => i !== index);
        updateLinks(newLinks);

        const newErrors = { ...errors };
        delete newErrors[index];
        setErrors(newErrors);
    };

    const handleChange = (
        index: number,
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const { value } = event.target;
        const newLinks = [...links];
        newLinks[index] = value;
        updateLinks(newLinks);

        const validationError = validateLink(value);
        setErrors((prev) => ({ ...prev, [index]: validationError }));
    };

    return (
        <div>
            <div className="mt-6 font-bold dark:font-normal dark:text-neutral-500">
                Social Media Links
            </div>
            {links.map((link, index) => (
                <div key={index} className="relative mb-4">
                    {links.length > 1 && (
                        <div
                            className="absolute top-0 right-0 z-10 flex cursor-pointer items-center justify-center rounded-full p-0.5 dark:bg-neutral-700/50"
                            onClick={() => handleRemoveLink(index)}
                        >
                            <Cross
                                width={'24px'}
                                classname={'scale-75 dark:fill-neutral-400'}
                            />
                        </div>
                    )}
                    <div className="mb-2 flex gap-2">
                        <InputField
                            type="text"
                            id={`url-${index}`}
                            name="url"
                            label="URL"
                            value={link}
                            onChange={(event) => handleChange(index, event)}
                            className="w-full"
                            error={errors[index]}
                        />
                    </div>
                </div>
            ))}
            <div className="mt-4">
                <Button
                    text={'Add Link'}
                    onClick={handleAddLink}
                    classname="mt-4"
                    disabled={links.length >= 10}
                />
                {links.length >= 10 && (
                    <p className="mt-2 text-sm text-red-500">
                        Maximum of 10 links allowed.
                    </p>
                )}
            </div>
        </div>
    );
};

export default SocialMediaLinks;
