import React from 'react';
import { AuthProvider } from '@contexts/AuthProvider';
import AppRoutes from './Routes';
import { PreloadedQuery } from 'react-relay';
import { RootQuery as RootQueryType } from '@graphql/queries/__generated__/RootQuery.graphql';

interface AppProps {
    preloadedQuery: PreloadedQuery<RootQueryType>;
}

const App: React.FC<AppProps> = ({ preloadedQuery }) => {
    return (
        <AuthProvider preloadedQuery={preloadedQuery}>
            <AppRoutes />
        </AuthProvider>
    );
};

export default App;
