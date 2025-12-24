import React, { Suspense, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router-dom';
import './index.css';
import 'react-tooltip/dist/react-tooltip.css';

import App from './App';
import { PreferencesProvider } from './contexts/PreferencesContext';
import { SnackbarProvider } from 'notistack';
import { loadQuery, RelayEnvironmentProvider } from 'react-relay/hooks';
import RelayEnvironment from './environment';
import { RootQuery } from './graphql/queries/RootQuery';

/** RouterSync: notify host when route inside MemoryRouter changes */
function RouterSync({ onNavigate, children }) {
    const location = useLocation();
    useEffect(() => {
        if (typeof onNavigate === 'function') onNavigate({ pathname: location.pathname });
    }, [location, onNavigate]);
    return children;
}

/**
 * mount(container, options)
 * Returns { onParentNavigate({ pathname }), cleanup() }
 *
 * Implementation note:
 * - root is local to each mount invocation (no shared module-level root)
 * - activePath is stored in closure to prevent cross-mount interference
 */
export async function mount(
    container,
    {
        initialPath = '/',
        onNavigate = null,
        onAuthSuccess = null,
        preloadedQuery: hostPreloadedQuery = null,
    } = {}
) {
    if (!container) throw new Error('[spixord] mount: container DOM element is required');

    // Prepare Relay preloadedQuery (host can supply one to avoid duplicate fetch)
    const preloadedQuery = hostPreloadedQuery ?? loadQuery(RelayEnvironment, RootQuery, {});

    let activePath = initialPath || '/';

    // create a root that is tied to *this* container only
    const root = ReactDOM.createRoot(container);

    function render(path) {
        const tree = (
            <RelayEnvironmentProvider environment={RelayEnvironment}>
                <Suspense fallback={'Loading...'}>
                    <PreferencesProvider>
                        <SnackbarProvider>
                            <MemoryRouter initialEntries={[path]} key={path}>
                                <RouterSync onNavigate={onNavigate}>
                                    <App preloadedQuery={preloadedQuery} onAuthSuccess={onAuthSuccess} />
                                </RouterSync>
                            </MemoryRouter>
                        </SnackbarProvider>
                    </PreferencesProvider>
                </Suspense>
            </RelayEnvironmentProvider>
        );

        root.render(tree);
    }

    // initial render
    render(activePath);

    return {
        onParentNavigate({ pathname: nextPath } = {}) {
            if (!nextPath || typeof nextPath !== 'string') return;
            if (nextPath === activePath) return;
            activePath = nextPath;
            // re-render with new initialEntries (key forces MemoryRouter reset)
            render(activePath);
        },

        cleanup() {
            try {
                // unmount only this mount's root
                root.unmount();
            } catch (e) {
                // ignore unmount errors
            }
        },
    };
}

export default mount;

