import { PhoneNumberUtil } from 'google-libphonenumber';

const phoneUtil = PhoneNumberUtil.getInstance();

const requiredField = (field: string): string =>
    field.trim() === '' ? 'This field is required' : '';

export const validateEmail = (newEmail: string): string => {
    if (newEmail.trim() === '') {
        return 'This is a required field';
    } else if (!newEmail.includes('@')) {
        return "Email should contain the '@' symbol";
    } else {
        return '';
    }
};

export const validateLegalName = (name: string): string => {
    return requiredField(name);
};

export const validatePhone = (phone: string): string => {
    try {
        phoneUtil.isValidNumber(phoneUtil.parseAndKeepRawInput(phone));
        return '';
    } catch (error) {
        return 'Invalid phone number';
    }
};

export const validatePortfolio = (portfolio: string): string => {
    return requiredField(portfolio);
};

export const validateExperience = (experience: string): string => {
    if (experience.trim() === '') {
        return 'This field is required';
    } else if (isNaN(Number(experience))) {
        return 'Please enter a valid number';
    } else {
        return '';
    }
};

export const validateSpecialization = (specialization: string): string => {
    return requiredField(specialization);
};

export const validateDescription = (description: string): string => {
    return requiredField(description);
};
