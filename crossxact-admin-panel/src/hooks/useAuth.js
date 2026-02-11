// src/hooks/useAuth.js (নতুন এবং শক্তিশালী অথেনটিকেশন হুক)

import { useState, useMemo } from 'react';

// এই হুকটি পুরো অ্যাপে ব্যবহারকারীর তথ্য এবং লগ-আউটের ব্যবস্থা করবে।
export const useAuth = () => {
    // useState ব্যবহার করে আমরা user অবজেক্টটিকে React-এর state-এর মধ্যে রাখব।
    // এর প্রাথমিক মান localStorage থেকে নেওয়া হবে।
    const [currentUser, setCurrentUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user'));
        } catch (error) {
            return null;
        }
    });

    // useMemo ব্যবহার করে আমরা username-টিকে ক্যাশ করব, যাতে প্রতি রেন্ডারে এটি নতুন করে না তৈরি হয়।
    const username = useMemo(() => currentUser?.username || 'Admin', [currentUser]);

    // এই ফাংশনটি localStorage থেকে টোকেন এবং ইউজার ডেটা মুছে দেবে এবং state আপডেট করবে।
    const logout = () => {
        localStorage.clear();
        setCurrentUser(null);
        // পেজ রিডাইরেক্টের কাজটি App.js করবে, যাতে কোড আরও পরিষ্কার থাকে।
    };

    // হুকটি বর্তমান ইউজার এবং logout ফাংশনটি রিটার্ন করবে।
    return { user: currentUser, username, logout };
};