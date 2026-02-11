// src/api/UserService.js (সংশোধিত এবং নির্ভুল)

import apiClient from './axiosConfig';

const BASE_URL = '/users';

/**
 * ব্যবহারকারী আনার জন্য (সার্ভার-সাইড পেজিনেশন, ফিল্টার ও সার্চ সহ)
 * এটি এখন নতুন /paged রুট ব্যবহার করবে
 */
export const getUsers = (params) => {
    return apiClient.get(`${BASE_URL}/paged`, { params });
};

/**
 * নির্দিষ্ট ব্যবহারকারীর তথ্য আপডেট করার জন্য
 */
export const updateUser = (userId, updateData) => {
    return apiClient.put(`${BASE_URL}/${userId}`, updateData);
};

/**
 * বাল্ক অ্যাকশন সম্পাদনের জন্য
 * এটি এখন নতুন /bulk-update রুট ব্যবহার করবে
 */
export const performBulkAction = (userIds, action) => {
    return apiClient.post(`${BASE_URL}/bulk-update`, { userIds, action });
};

// দ্রষ্টব্য: এখানে আর কোনো কোডের প্রয়োজন নেই। এটি এখন বিশুদ্ধ একটি API সার্ভিস ফাইল।