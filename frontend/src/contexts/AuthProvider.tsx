import React, { ReactNode, useEffect } from 'react';
import { PreloadedQuery, usePreloadedQuery } from 'react-relay';
import { RootQuery } from '@graphql/queries/RootQuery';
import { RootQuery as RootQueryType } from '@graphql/queries/__generated__/RootQuery.graphql';
import { AuthState, useAuthStore } from '@stores/authStore';

type AuthProviderProps = {
    preloadedQuery: PreloadedQuery<RootQueryType>;
    children: ReactNode;
};

export const AuthProvider = ({
    preloadedQuery,
    children,
}: AuthProviderProps) => {
    const data = usePreloadedQuery<RootQueryType>(RootQuery, preloadedQuery);
    const setAuth = useAuthStore((state: AuthState) => state.setAuth);
    const authResolved = useAuthStore((state: AuthState) => state.authResolved);

    useEffect(() => {
        setAuth(data.isAuthenticated ?? false, data.me);
    }, [data, setAuth]);

    // Don't render routes until the server's answer is in the store; otherwise
    // ProtectedRoute sees "logged out" for one render and redirects.
    if (!authResolved) return null;
    return <>{children}</>;
};
