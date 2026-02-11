'use client';
import React from 'react';
import { SettingsProvider } from '@/context/SettingsContext';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { SocketProvider } from '@/context/SocketContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/config/i18n';

export default function Providers({ children }) {
    return (
        <SettingsProvider>
        <AuthProvider>
        <ThemeProvider>
        <SocketProvider>
        <NotificationProvider>
            <I18nextProvider i18n={i18n}>
                {children}
            </I18nextProvider>
        </NotificationProvider>
        </SocketProvider>
        </ThemeProvider>
        </AuthProvider>
        </SettingsProvider>
    );
}