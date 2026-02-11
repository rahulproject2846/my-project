"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSettings } from './SettingsContext';

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

const defaultTheme = {
    themeMode: 'dark', // ডিফল্ট থিম
    primaryColor: '#38bdf8',
    secondaryColor: '#ec4899',
    borderRadius: 8,
    fontFamily: "'Poppins', sans-serif"
};

export const ThemeProvider = ({ children }) => {
    const { settings, loadingSettings } = useSettings();
    const [theme, setTheme] = useState('dark'); // Initial state can be 'dark' or 'light'
    const [loadingTheme, setLoadingTheme] = useState(true);

    const applyThemeToDOM = useCallback((themeSettings) => {
        const root = document.documentElement;
        if (!root) return;

        // Dynamic properties based on fetched settings
        root.style.setProperty('--primary-color', themeSettings.primary_color || defaultTheme.primaryColor);
        root.style.setProperty('--secondary-color', themeSettings.secondary_color || defaultTheme.secondaryColor);
        root.style.setProperty('--border-radius', `${themeSettings.border_radius || defaultTheme.borderRadius}px`);
        root.style.setProperty('--font-family', themeSettings.font_family || defaultTheme.fontFamily);
    }, []);

    useEffect(() => {
        const userPreference = localStorage.getItem('theme');
        if (userPreference) {
            setTheme(userPreference);
        }
        setLoadingTheme(false);
    }, []);

    useEffect(() => {
        if (loadingSettings) return;

        if (settings?.appearance) {
            applyThemeToDOM(settings.appearance);
            // Only set theme from settings if no user preference is saved
            if (!localStorage.getItem('theme')) {
                setTheme(settings.appearance.theme_mode || 'dark');
            }
        }
    }, [settings, loadingSettings, applyThemeToDOM]);

    useEffect(() => {
        if (!loadingTheme) {
            document.body.setAttribute('data-theme', theme);
            localStorage.setItem('theme', theme);
        }
    }, [theme, loadingTheme]);

    const toggleTheme = () => {
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
    };

    const value = { theme, toggleTheme, loadingTheme };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};