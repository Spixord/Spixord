import React, { ReactNode, useEffect } from 'react';
import { PreloadedQuery, usePreloadedQuery, useQueryLoader } from 'react-relay';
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
    const [queryRef, loadQuery] = useQueryLoader(RootQuery, preloadedQuery);
    const data = usePreloadedQuery<RootQueryType>(
        RootQuery,
        queryRef ?? preloadedQuery
    );

    const setAuth = useAuthStore((state: AuthState) => state.setAuth);

    useEffect(() => {
        setAuth(data.isAuthenticated ?? false, data.me);
    }, [data, setAuth]);

    return <>{children}</>;
};
