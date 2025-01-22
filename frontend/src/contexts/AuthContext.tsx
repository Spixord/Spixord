import React, {
    createContext,
    useContext,
    ReactNode,
    JSX,
    useEffect,
    useState,
} from 'react';
import { usePreloadedQuery, PreloadedQuery } from 'react-relay';
import { RootQuery } from '../graphql/queries/RootQuery';
import { RootQuery as RootQueryType } from '../graphql/queries/__generated__/RootQuery.graphql';

// Create separate contexts
const AuthStatusContext = createContext<boolean | null>(null);
const UserContext = createContext<any>(null);

// Custom hooks to access individual contexts
export const useAuthStatus = (): boolean => {
    const context = useContext(AuthStatusContext);
    if (context === null) {
        throw new Error('useAuthStatus must be used within an AuthProvider');
    }
    return context;
};

export const useUser = (): any => {
    const context = useContext(UserContext);
    if (context === null) {
        throw new Error('useUser must be used within an AuthProvider');
    }
    return context;
};

type AuthProviderProps = {
    preloadedQuery: PreloadedQuery<RootQueryType>;
    children: ReactNode;
};

export const AuthProvider = ({
    preloadedQuery,
    children,
}: AuthProviderProps): JSX.Element => {
    const data = usePreloadedQuery<RootQueryType>(RootQuery, preloadedQuery);

    const isAuthenticated = data.isAuthenticated ?? false;

    return (
        <AuthStatusContext.Provider value={isAuthenticated}>
            <UserContext.Provider value={data.me}>
                {children}
            </UserContext.Provider>
        </AuthStatusContext.Provider>
    );
};
