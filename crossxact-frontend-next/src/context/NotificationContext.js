'use client';

import React, { createContext, useContext } from 'react';
import { notification } from 'antd';

// 1. Context তৈরি করা হচ্ছে
const NotificationContext = createContext(null);

// 2. Provider কম্পোনেন্ট তৈরি করা হচ্ছে
export const NotificationProvider = ({ children }) => {
    const [api, contextHolder] = notification.useNotification();

    const notify = (type, message, description = '', duration = 4.5) => {
        api[type]({
            message,
            description,
            duration,
        });
    };

    return (
        <NotificationContext.Provider value={{ notify }}>
            {/* contextHolder পুরো অ্যাপে নোটিফিকেশন দেখানোর জন্য জরুরি */}
            {contextHolder}
            {children}
        </NotificationContext.Provider>
    );
};

// 3. কাস্টম হুক তৈরি করা হচ্ছে, যা আমরা অন্য কম্পোনেন্টে ব্যবহার করব
export const useNotification = () => {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error('useNotification must be used within a NotificationProvider');
    }
    return context;
};