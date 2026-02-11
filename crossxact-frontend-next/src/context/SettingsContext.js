"use client";

import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import apiClient from '../services/apiClient';

const SettingsContext = createContext(null);
export const useSettings = () => useContext(SettingsContext);

export const SettingsProvider = ({ children }) => {
    const [settings, setSettings] = useState(null);
    const [loadingSettings, setLoadingSettings] = useState(true);
    
    // মেইনটেন্যান্স মোডের জন্য একটি নতুন এবং সম্পূর্ণ স্টেট
    const [maintenanceMode, setMaintenanceMode] = useState({
        isActive: false,
        message: '',
    });

    const fetchSettings = useCallback(async () => {
        setLoadingSettings(true);
        try {
            // এই API কলটি ব্যাকএন্ড থেকে সাইটের সাধারণ সেটিংস আনার চেষ্টা করবে
            const response = await apiClient.get('/settings/public');
            
            // যদি সফল হয়, তাহলে মেইনটেন্যান্স মোড অফ আছে
            setSettings(response.data);
            setMaintenanceMode({ isActive: false, message: '' });

        } catch (error) {
            // যদি API কল ব্যর্থ হয়, তাহলে আমরা চেক করব এটি কি মেইনটেন্যান্স এরর কিনা
            if (error.response?.status === 503 && error.response?.data?.maintenance) {
                // যদি 503 এরর হয়, তাহলে মেইনটেন্যান্স মোড অন আছে
                setMaintenanceMode({
                    isActive: true,
                    message: error.response.data.message,
                });
            } else {
                // অন্য কোনো কারণে API কল ব্যর্থ হলে কনসোলে এরর দেখান
                console.error('Failed to load settings:', error);
                // একটি ফলব্যাক হিসেবে, আমরা সাইটটিকে মেইনটেন্যান্স মোডে দেখাতে পারি
                setMaintenanceMode({ 
                    isActive: true, 
                    message: 'Could not connect to the server. Please try again later.'
                });
            }
        } finally {
            setLoadingSettings(false);
        }
    }, []);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    // vvv--- মূল পরিবর্তন এখানে ---vvv
    // যে ভ্যালুগুলো পুরো অ্যাপে সরবরাহ করা হবে
    const value = {
        settings,
        loadingSettings,
        maintenanceMode, // <-- নতুন স্টেটটি এখন এখানে সরবরাহ করা হচ্ছে
    };
    // ^^^-----------------------^^^

    return (
        <SettingsContext.Provider value={value}>
            {children}
        </SettingsContext.Provider>
    );
};