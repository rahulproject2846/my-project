// src/context/AuthContext.js (চূড়ান্ত সংস্করণ - লগইন অবস্থা ধরে রাখার জন্য)

'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '@/services/apiClient';
import AuthModal from '@/components/auth/AuthModal'; 

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [loading, setLoading] = useState(true); // <-- লোডিং অবস্থা ট্র্যাক করার জন্য নতুন স্টেট
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [authError, setAuthError] = useState(null);

    // --- **এই useEffect টিই হলো মূল সমাধান** ---
    useEffect(() => {
        const verifyUser = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                apiClient.defaults.headers.Authorization = `Bearer ${token}`;
                try {
                    // সার্ভার থেকে ব্যবহারকারীর তথ্য নিয়ে আসা হচ্ছে
                    const { data } = await apiClient.get('/auth/me'); // <-- এই API রুটটি আমাদের তৈরি করতে হবে
                    setUser(data.user);
                    setIsLoggedIn(true);
                } catch (error) {
                    // যদি টোকেনটি অবৈধ হয়, তাহলে স্টোরেজ থেকে মুছে ফেলা হচ্ছে
                    localStorage.removeItem('token');
                    apiClient.defaults.headers.Authorization = null;
                    console.error("Session verification failed:", error);
                }
            }
            setLoading(false); // <-- যাচাই প্রক্রিয়া শেষ হলে লোডিং বন্ধ হবে
        };
        verifyUser();
    }, []); // <-- [] মানে এই ইফেক্টটি فقط অ্যাপ লোড হওয়ার সময় একবার চলবে

    const openAuthModal = () => setIsAuthModalOpen(true);
    const closeAuthModal = () => { setIsAuthModalOpen(false); setAuthError(null); };

    const login = async (email, password) => {
        try {
            setAuthError(null);
            const { data } = await apiClient.post('/auth/login', { email, password });
            localStorage.setItem('token', data.token); // <-- লগইন করার সময় টোকেন সেভ করা হচ্ছে
            apiClient.defaults.headers.Authorization = `Bearer ${data.token}`;
            setUser(data.user);
            setIsLoggedIn(true);
            closeAuthModal();
        } catch (error) {
            setAuthError(error.response?.data?.message || 'Login failed.');
        }
    };
    
    const logout = () => {
        localStorage.removeItem('token'); // <-- লগআউট করার সময় টোকেন মুছে ফেলা হচ্ছে
        apiClient.defaults.headers.Authorization = null;
        setUser(null);
        setIsLoggedIn(false);
        // আপনি চাইলে ব্যবহারকারীকে হোম পেজে redirect করতে পারেন: window.location.href = '/';
    };

    const register = async (name, email, password) => {
         try {
            setAuthError(null);
            const { data } = await apiClient.post('/auth/register', { name, email, password });
            localStorage.setItem('token', data.token); // <-- রেজিস্ট্রেশনের পরেও লগইন হবে
            apiClient.defaults.headers.Authorization = `Bearer ${data.token}`;
            setUser(data.user);
            setIsLoggedIn(true);
            closeAuthModal();
        } catch (error) {
            setAuthError(error.response?.data?.message || 'Registration failed.');
        }
    };

    const value = {
        user,
        isLoggedIn,
        loading, // <-- লোডিং স্টেটটি বাইরে পাঠানো হচ্ছে
        login,
        logout,
        register,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        authError,
    };

    return (
        <AuthContext.Provider value={value}>
            <AuthModal />
            {/* লোডিং শেষ হওয়ার পরেই children রেন্ডার হবে, যা UI ফ্ল্যাশ রোধ করবে */}
            {!loading && children} 
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);