import axios from 'axios';

const apiClient = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
});

// apiClient-এর ইন্টারসেপ্টরগুলো এখানে অপরিবর্তিত থাকবে (যদি প্রয়োজন হয়)

export default apiClient;