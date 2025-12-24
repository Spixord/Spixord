import React, { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import 'react-tooltip/dist/react-tooltip.css';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { loadQuery, RelayEnvironmentProvider } from 'react-relay/hooks';
import RelayEnvironment from './environment';
import { RootQuery } from './graphql/queries/RootQuery';
import { SnackbarProvider } from 'notistack';
import {BrowserRouter} from "react-router-dom";

const preloadedQuery = loadQuery(RelayEnvironment, RootQuery, {});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
    //<React.StrictMode>
    <RelayEnvironmentProvider environment={RelayEnvironment}>
        <Suspense fallback={'Loading...'}>
            <PreferencesProvider>
                <SnackbarProvider>
                    <BrowserRouter>
                        <App preloadedQuery={preloadedQuery} />
                    </BrowserRouter>
                </SnackbarProvider>
            </PreferencesProvider>
        </Suspense>
    </RelayEnvironmentProvider>
    //</React.StrictMode>
);

reportWebVitals();
