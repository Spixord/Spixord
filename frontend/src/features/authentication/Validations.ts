// Helper function to return an empty string or an error message
const requiredField = (field: string): string => {
    return field.trim() === '' ? 'This field is required' : '';
};

export const validateEmail = (email: string): string => {
    // Check if empty
    if (!email || email.trim() === '') {
        return 'This is a required field';
    }

    const trimmedEmail = email.trim();

    // Check length constraints
    if (trimmedEmail.length > 254) {
        return 'Email address is too long (max 254 characters)';
    }

    // Basic structure validation
    const atSymbolCount = (trimmedEmail.match(/@/g) || []).length;
    if (atSymbolCount === 0) {
        return "Email should contain the '@' symbol";
    }
    if (atSymbolCount > 1) {
        return "Email should contain only one '@' symbol";
    }

    // Split into local and domain parts
    const [localPart, domainPart] = trimmedEmail.split('@');

    // Validate local part (before @)
    if (!localPart || localPart.length === 0) {
        return 'Email must have a username before @';
    }
    if (localPart.length > 64) {
        return 'Username part is too long (max 64 characters)';
    }
    if (localPart.startsWith('.') || localPart.endsWith('.')) {
        return 'Username cannot start or end with a period';
    }
    if (localPart.includes('..')) {
        return 'Username cannot contain consecutive periods';
    }
    if (!/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(localPart)) {
        return 'Username contains invalid characters';
    }

    // Validate domain part (after @)
    if (!domainPart || domainPart.length === 0) {
        return 'Email must have a domain after @';
    }
    if (domainPart.length > 253) {
        return 'Domain is too long (max 253 characters)';
    }
    if (domainPart.startsWith('.') || domainPart.endsWith('.')) {
        return 'Domain cannot start or end with a period';
    }
    if (domainPart.startsWith('-') || domainPart.endsWith('-')) {
        return 'Domain cannot start or end with a hyphen';
    }

    // Check for at least one dot in domain
    if (!domainPart.includes('.')) {
        return 'Domain must contain at least one period';
    }

    // Validate domain labels
    const domainLabels = domainPart.split('.');
    for (const label of domainLabels) {
        if (label.length === 0) {
            return 'Domain cannot have empty parts between periods';
        }
        if (label.length > 63) {
            return 'Domain label is too long (max 63 characters per part)';
        }
        if (!/^[a-zA-Z0-9-]+$/.test(label)) {
            return 'Domain contains invalid characters';
        }
        if (label.startsWith('-') || label.endsWith('-')) {
            return 'Domain parts cannot start or end with a hyphen';
        }
    }

    // Validate TLD (top-level domain)
    const tld = domainLabels[domainLabels.length - 1];
    if (!/^[a-zA-Z]{2,}$/.test(tld)) {
        return 'Top-level domain must be at least 2 letters';
    }

    // Comprehensive regex validation (RFC 5322 simplified)
    const emailRegex =
        /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

    if (!emailRegex.test(trimmedEmail)) {
        return 'Please enter a valid email address';
    }

    return '';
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
