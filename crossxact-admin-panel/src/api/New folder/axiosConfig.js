// src/api/axiosConfig.js

import axios from 'axios';

// একটি নতুন axios ইনস্ট্যান্স তৈরি করুন
const apiClient = axios.create({
    baseURL: 'http://localhost:5000/api', // আপনার ব্যাকএন্ডের প্রধান API URL
    headers: {
        'Content-Type': 'application/json',
    },
});

// একটি রিকোয়েস্ট ইন্টারসেপ্টর যোগ করুন
// এটি প্রতিটি রিকোয়েস্ট পাঠানোর আগে কাজ করবে
apiClient.interceptors.request.use(
    (config) => {
        // localStorage থেকে টোকেন নিন
        const token = localStorage.getItem('token');
        
        // যদি টোকেন থাকে, তাহলে রিকোয়েস্টের হেডারে যোগ করুন
        if (token) {
            config.headers['x-auth-token'] = token;
        }
        
        return config;
    },
    (error) => {
        // রিকোয়েস্ট পাঠানোর সময় কোনো এরর হলে
        return Promise.reject(error);
    }
);

export default apiClient;