// src/services/apiClient.js (চূড়ান্ত, অপটিমাইজড এবং সুরক্ষিত সংস্করণ)

import axios from 'axios';

const apiClient = axios.create({
    baseURL: 'http://localhost:5000/api',
});

// রিকোয়েস্ট ইন্টারসেপ্টর: প্রতিটি রিকোয়েস্ট পাঠানোর আগে এটি চলবে
// এটি localStorage থেকে টোকেন নিয়ে হেডারে যোগ করবে। আপনার আগের কোডটি এখানে ঠিকই ছিল।
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['x-auth-token'] = token;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// <<--- নতুন এবং সবচেয়ে গুরুত্বপূর্ণ পরিবর্তন ---<<
// রেসপন্স ইন্টারসেপ্টর: সার্ভার থেকে প্রতিটি রেসপন্স আসার পর এটি চলবে
apiClient.interceptors.response.use(
    // ধাপ ১: যদি রেসপন্স সফল হয় (status 2xx), তাহলে কোনো কিছু না করে সরাসরি পাস করে দাও।
    (response) => {
        return response;
    },
    // ধাপ ২: যদি রেসপন্সে কোনো error আসে (status 4xx বা 5xx)
    (error) => {
        // আমরা চেক করব error-টি কি একটি API error এবং তার স্ট্যাটাস কোড আছে কিনা
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            // যদি 401 (Unauthorized) বা 403 (Forbidden) error হয়,
            // তার মানে টোকেনটি অকার্যকর বা ইউজারের পারমিশন নেই।
            
            // আমরা সরাসরি পেজ রিডাইরেক্ট না করে একটি কাস্টম ইভেন্ট (সংকেত) পাঠাব।
            // এই সংকেতটি আমাদের App.js ফাইল শুনতে পাবে এবং লগ-আউটের ব্যবস্থা করবে।
            // এটি ইনফিনিট লুপের সমস্যা সমাধান করে।
            window.dispatchEvent(new Event('auth-error'));
        }
        
        // অন্য যেকোনো error হলে, সেটি স্বাভাবিকভাবেই পরের ধাপে যাবে।
        return Promise.reject(error);
    }
);
// <<--- পরিবর্তন শেষ ---<<


export default apiClient;