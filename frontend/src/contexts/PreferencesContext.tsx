import React, {
    createContext,
    useState,
    useEffect,
    ReactNode,
    FC,
} from 'react';

interface PreferencesContextType {
    darkMode: boolean;
    toggleDarkMode: () => void;
}

export const PreferencesContext = createContext<
    PreferencesContextType | undefined
>(undefined);

interface PreferencesProviderProps {
    children: ReactNode;
}

export const PreferencesProvider: FC<PreferencesProviderProps> = ({
    children,
}) => {
    const [darkMode, setDarkMode] = useState<boolean>(() => {
        return localStorage.getItem('darkMode') === 'true';
    });

    useEffect(() => {
        localStorage.setItem('darkMode', String(darkMode));
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [darkMode]);

    const toggleDarkMode = () => {
        setDarkMode((prevMode) => !prevMode);
    };

    return (
        <PreferencesContext.Provider value={{ darkMode, toggleDarkMode }}>
            {children}
        </PreferencesContext.Provider>
    );
};
