export interface Role {
    name: string;
}

export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    gender?: string | null;
    dateOfBirth?: string | null;
    address?: string | null;
    company?: string | null;
    experience?: number | null;
    industry?: string | null;
    jobTitle?: string | null;
    preferredLang?: string | null;
    isActive?: boolean;
    isAdmin?: boolean;
    isVerified?: boolean;
    roles: readonly Role[];
}
