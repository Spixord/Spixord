import { create } from 'zustand';
import { User } from '../types/user';

export interface AuthState {
    isAuthenticated: boolean;
    user: User | null;
    setAuth: (isAuthenticated: boolean, user?: User | null) => void;
    clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    isAuthenticated: false,
    user: null,
    setAuth: (isAuthenticated, user) =>
        set(() => ({
            isAuthenticated,
            user,
        })),
    clearAuth: () =>
        set(() => ({
            isAuthenticated: false,
            user: null,
        })),
}));
