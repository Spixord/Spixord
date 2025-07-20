// Helper function to return an empty string or an error message
const requiredField = (field: string): string => {
    return field.trim() === '' ? 'This field is required' : '';
};

export const validateEmail = (newEmail: string): string => {
    if (newEmail === '') {
        return 'This is a required field';
    } else if (!newEmail.includes('@')) {
        return "Email should contain the '@' symbol";
    } else {
        return '';
    }
};

export const validateFirstName = (newFirstName: string): string => {
    return requiredField(newFirstName);
};

export const validateLastName = (newLastName: string): string => {
    return requiredField(newLastName);
};

export const validatePassword = (
    newPassword: string,
    firstName: string,
    lastName: string,
    email: string
): { [key: string]: boolean } => {
    const hasMinLength = newPassword.length >= 8;
    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);
    const hasSpecialCharacter = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);
    const hasNoEmailFirstNameLastName =
        !newPassword.toLowerCase().includes(email.toLowerCase()) &&
        !newPassword.toLowerCase().includes(firstName.toLowerCase()) &&
        !newPassword.toLowerCase().includes(lastName.toLowerCase());

    return {
        hasMinLength,
        hasUpperCase,
        hasLowerCase,
        hasNumber,
        hasSpecialCharacter,
        hasNoEmailFirstNameLastName,
    };
};

export const validateConfirmPassword = (
    newRePassword: string,
    password: string
): string => {
    if (newRePassword !== password) {
        return 'Passwords do not match';
    } else {
        return '';
    }
};

export const validateDate = (newDate: string): string => {
    return requiredField(newDate);
};

export const validateGender = (newGender: string): string => {
    return requiredField(newGender);
};

export const validateAddress = (newAddress: string): string => {
    return requiredField(newAddress);
};

export const validateLanguage = (newLang: string): string => {
    return requiredField(newLang);
};

export const validateCompany = (newCompany: string): string => {
    return requiredField(newCompany);
};

export const validateJobTitle = (newJobTitle: string): string => {
    return requiredField(newJobTitle);
};

export const validateIndustry = (newIndustry: string): string => {
    return requiredField(newIndustry);
};

export const validateExperience = (newExperience: string): string => {
    return requiredField(newExperience);
};
