import React, { Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { RelayEnvironmentProvider } from 'react-relay/hooks';
import RelayEnvironment from './environment';
import { SnackbarProvider } from 'notistack';
import './index.css';
import { WaitListDemo } from '@pages/WaitListDemo';
// import { WaitListDemo } from '@pages/WaitListDemo';

const container = document.getElementById('root');
if (!container) throw new Error('Root container not found');

const App = () => (
    <RelayEnvironmentProvider environment={RelayEnvironment}>
        <Suspense fallback={<div>Loading…</div>}>
            <SnackbarProvider>
                <BrowserRouter>
                    <Routes>
                        {/*<Route path="/" element={<WaitList />} />*/}
                        {/*<Route path="*" element={<WaitList />} />*/}
                        <Route path="/" element={<WaitListDemo />} />
                        <Route path="*" element={<WaitListDemo />} />
                    </Routes>
                </BrowserRouter>
            </SnackbarProvider>
        </Suspense>
    </RelayEnvironmentProvider>
);

createRoot(container).render(<App />);
