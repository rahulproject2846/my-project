// src/services/userService.js (Phase 2.1 সংস্করণে আপডেট করা)

import apiClient from './apiClient';

const BASE_URL = '/users';

// সার্ভার-সাইড পেজিনেশন, ফিল্টার ও সার্চ সহ ব্যবহারকারী আনার জন্য
export const getUsers = (params) => {
    return apiClient.get(`${BASE_URL}/paged`, { params });
};

// নির্দিষ্ট ব্যবহারকারীর তথ্য আপডেট করার জন্য
export const updateUser = (userId, updateData) => {
    return apiClient.put(`${BASE_URL}/${userId}`, updateData);
};

// বাল্ক অ্যাকশন সম্পাদনের জন্য
export const performBulkAction = (userIds, action) => {
    return apiClient.post(`${BASE_URL}/bulk-update`, { userIds, action });
};

// ব্যবহারকারীকে স্থায়ীভাবে ডিলিট করার জন্য
export const hardDeleteUser = (userId) => {
    return apiClient.delete(`${BASE_URL}/${userId}`);
};

// ব্যবহারকারীকে আর্কাইভ থেকে পুনরুদ্ধার করার জন্য
export const restoreUser = (userId) => {
    return apiClient.put(`${BASE_URL}/${userId}`, { account_status: 'active' });
};

// অ্যাডমিন কর্তৃক পাসওয়ার্ড রিসেট শুরু করার জন্য (নতুন যুক্ত করা হয়েছে)
export const forcePasswordReset = (userId) => {
    return apiClient.post(`${BASE_URL}/${userId}/force-password-reset`);
};