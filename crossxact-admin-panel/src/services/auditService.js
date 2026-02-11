// src/services/auditService.js (v2.0 - Final and Complete Version)

import apiClient from './apiClient';

const BASE_URL = '/audit-logs';

/**
 * অডিট লগগুলো পেজিনেশন এবং ফিল্টার সহ আনার জন্য
 * @param {Object} params - page, limit, adminId, actionType, targetId, startDate, endDate
 * @returns {Promise}
 */
export const getAuditLogs = (params) => {
    return apiClient.get(BASE_URL, { params });
};

/**
 * অডিট লগ থেকে সমস্ত ইউনিক অ্যাডমিনদের তালিকা আনার জন্য
 * @returns {Promise}
 */
export const getAdmins = async () => {
    // এখানে পরিবর্তন করুন: 'admins' কে 'actors' এ
    return await apiClient.get('/audit-logs/actors'); 
};

/**
 * অডিট লগ থেকে সমস্ত ইউনিক অ্যাকশন টাইপের তালিকা আনার জন্য
 * @returns {Promise}
 */
export const getActionTypes = async () => {
    // এখানে পরিবর্তন করুন: 'action-types' কে 'actions' এ
    return await apiClient.get('/audit-logs/actions'); 
};


// দ্রষ্টব্য: উপরের দুটি ফাংশন (getAdmins, getActionTypes)
// ধাপ ১-এ বানানো নতুন ব্যাকএন্ড API এন্ডপয়েন্টগুলোকে কল করে।