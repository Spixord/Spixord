import React, { useState } from 'react';
import InputField from './InputField';
import { Button } from './Button';
import Cross from '../assets/svg/cross';

interface SocialMediaLink {
    platform: string;
    url: string;
}

const SocialMediaLinks: React.FC = () => {
    const [links, setLinks] = useState<SocialMediaLink[]>([
        { platform: '', url: '' },
    ]);

    const handleAddLink = () => {
        setLinks([...links, { platform: '', url: '' }]);
    };

    const handleRemoveLink = (index: number) => {
        const newLinks = links.filter((_, i) => i !== index);
        setLinks(newLinks);
    };

    const handleChange = (
        index: number,
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const { name, value } = event.target;
        const newLinks = links.map((link, i) =>
            i === index ? { ...link, [name]: value } : link
        );
        setLinks(newLinks);
    };

    return (
        <div>
            <div
                className={
                    'mt-6 font-bold dark:font-normal dark:text-neutral-500'
                }
            >
                Social Media Links
            </div>
            {links.map((link, index) => (
                <div key={index}>
                    <div
                        className={'z-10 flex justify-end'}
                        onClick={() => handleRemoveLink(index)}
                    >
                        <div
                            className={
                                'absolute flex cursor-pointer items-center justify-center rounded-full p-0.5 dark:bg-neutral-700/50'
                            }
                        >
                            <Cross
                                width={'24px'}
                                classname={'scale-75 dark:fill-neutral-400'}
                            />
                        </div>
                    </div>
                    <div className="mb-2 flex gap-2">
                        <InputField
                            type={'text'}
                            id={`platform-${index}`}
                            name="platform"
                            label={'Platform'}
                            value={link.platform}
                            onChange={(event) => handleChange(index, event)}
                            classname={'w-1/3'}
                        />

                        <InputField
                            type={'text'}
                            id={`url-${index}`}
                            name="url"
                            label={'URL'}
                            value={link.url}
                            onChange={(event) => handleChange(index, event)}
                            classname={'w-full'}
                        />
                    </div>
                </div>
            ))}
            <Button
                text={'Add Link'}
                onClick={handleAddLink}
                classname={'mt-4'}
            />
        </div>
    );
};

export default SocialMediaLinks;
