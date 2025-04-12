export interface Role {
    name: string;
}

export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    gender: string;
    dateOfBirth: string;
    address: string;
    company: string;
    experience: number;
    industry: string;
    jobTitle: string;
    preferredLang: string;
    roles: Role[];
}
