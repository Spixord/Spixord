import { User } from '@shared-types/user';

export const hasRole = (user: User | null, roleName: string): boolean => {
    return user?.roles?.some((role) => role.name === roleName) ?? false;
};
