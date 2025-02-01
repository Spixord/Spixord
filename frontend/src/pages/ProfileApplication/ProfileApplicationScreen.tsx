import React from 'react';
import { MegaMenu } from '../../layouts/MegaMenu';

const ProfileApplicationScreen = () => {
    return (
        <div className={'w-full '}>
            <MegaMenu
                classname={
                    'sticky backdrop-filter backdrop-blur-lg bg-opacity-70 firefox:bg-opacity-90 z-10'
                }
            />
            <div
                className={'flex justify-center items-center bg-neutral-100'}
            ></div>
        </div>
    );
};

export default ProfileApplicationScreen;
