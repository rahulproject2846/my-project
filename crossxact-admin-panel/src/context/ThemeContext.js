// src/context/ThemeContext.js (FINAL & SYNCED VERSION)
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import apiClient from '../services/apiClient';

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

const defaultTheme = {
    themeMode: 'light', primaryColor: '#1677ff', borderRadius: 6, fontFamily: "'Roboto', sans-serif"
};

export const ThemeProvider = ({ children }) => {
    const [theme, setTheme] = useState(defaultTheme);
    const [loadingTheme, setLoadingTheme] = useState(true);

    const fetchInitialTheme = useCallback(async () => {
        setLoadingTheme(true);
        try {
            const response = await apiClient.get('/settings');
            const appearance = response.data?.appearance;
            if (appearance) {
                const formattedTheme = {
                    themeMode: appearance.theme_mode || 'light',
                    primaryColor: appearance.primary_color || defaultTheme.primaryColor,
                    borderRadius: appearance.border_radius || defaultTheme.borderRadius,
                    fontFamily: appearance.font_family || defaultTheme.fontFamily,
                };
                setTheme(formattedTheme);
            } else { setTheme(defaultTheme); }
        } catch (error) { setTheme(defaultTheme); }
        finally { setLoadingTheme(false); }
    }, []);

    useEffect(() => { fetchInitialTheme(); }, [fetchInitialTheme]);

    const updateGlobalTheme = useCallback((newThemeSettings) => {
        setTheme(prev => ({ ...prev, ...newThemeSettings }));
    }, []);

    const value = { theme, loadingTheme, updateGlobalTheme, reloadTheme: fetchInitialTheme };
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};