import { create } from 'zustand';
import { User } from '@shared-types/user';

export interface AuthState {
    isAuthenticated: boolean;
    authResolved: boolean;
    user: User | null;
    setAuth: (isAuthenticated: boolean, user?: User | null) => void;
    clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    isAuthenticated: false,
    authResolved: false,
    user: null,
    setAuth: (isAuthenticated, user) =>
        set(() => ({
            isAuthenticated,
            user: user ?? null,
            authResolved: true,
        })),
    clearAuth: () =>
        set(() => ({ isAuthenticated: false, user: null, authResolved: true })),
}));
