import React from 'react';
import PropTypes from 'prop-types';
import { AuthProvider } from './contexts/AuthContext';
import AppRoutes from './Routes';

function App({ preloadedQuery }) {
    return (
        <AuthProvider preloadedQuery={preloadedQuery}>
            <AppRoutes />
        </AuthProvider>
    );
}

App.propTypes = {
    preloadedQuery: PropTypes.shape({
        environment: PropTypes.object.isRequired,
        fetchKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        id: PropTypes.string,
        isDisposed: PropTypes.bool,
        name: PropTypes.string.isRequired,
        variables: PropTypes.object.isRequired,
    }).isRequired,
};

export default App;
