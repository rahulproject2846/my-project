// backend/middleware/auditMiddleware.js (v2.0 - The Immutable Chronicler)

import AuditLog from '../models/AuditLog.js';
import mongoose from 'mongoose';

/**
 * একটি অডিট লগ এন্ট্রি তৈরি করার জন্য একটি শক্তিশালী হেল্পার ফাংশন।
 * এটিকে এখন থেকে যেকোনো রুটের ভেতরে সরাসরি কল করা যেতে পারে।
 *
 * @param {Object} actor - যে কাজটি করেছে { id, username }
 * @param {String} action - কী ধরনের কাজ করা হয়েছে (e.g., 'USER.UPDATE.STATUS')
 * @param {Object} target - যার উপর কাজটি করা হয়েছে { id, type, displayName }
 * @param {Object} context - রিকোয়েস্টের কনটেক্সট { ipAddress, source }
 * @param {Object} details - { changes: [{ field, oldValue, newValue }], message: '...' }
 * @param {'SUCCESS'|'FAILURE'} status - অ্যাকশনের ফলাফল
 * @param {String} [failure_reason] - যদি ব্যর্থ হয়, তার কারণ
 */
export const createAuditLog = async ({ actor, action, target, context, details, status = 'SUCCESS', failure_reason = null }) => {
    try {
        if (!actor || !actor.id || !actor.username) {
            console.error('AuditLog Error: Actor (user with id and username) is required.');
            return;
        }
        
        const logEntry = new AuditLog({
            actor: {
                id: actor.id,
                username: actor.username,
            },
            action,
            target,
            changes: details.changes || [],
            details: details.message,
            context,
            status,
            failure_reason
        });
        
        await logEntry.save();

    } catch (error) {
        console.error('CRITICAL: Failed to create audit log entry:', error);
    }
};

/**
 * একটি মিডলওয়্যার যা একটি রুটের জন্য स्वचालितভাবে "Before" এবং "After" ডেটার স্ন্যাপশট নেয়।
 * এটি UPDATE রুটের জন্য বিশেষভাবে ডিজাইন করা হয়েছে।
 */
export const captureState = () => {
    return async (req, res, next) => {
        // শুধুমাত্র PUT এবং PATCH রিকোয়েস্টের জন্য কাজ করবে
        if (req.method !== 'PUT' && req.method !== 'PATCH') {
            return next();
        }

        try {
            const { id } = req.params;
            if (id && mongoose.Types.ObjectId.isValid(id)) {
                // মডেলে প্রবেশ করার একটি ডাইনামিক উপায় (যদি ಸಾಧ್ಯ হয়)
                // আপাতত, আমরা ধরে নিচ্ছি যে এটি Transaction বা User হতে পারে
                // একটি আরো ভালো উপায় হতে পারে রুটের উপর ভিত্তি করে মডেল নির্ধারণ করা
                const model = findModelFromRequest(req);
                if(model){
                    // পরিবর্তনের আগের অবস্থা সংরক্ষণ করা হচ্ছে
                    res.locals.beforeState = await model.findById(id).lean();
                }
            }
        } catch (error) {
            console.error('Audit Middleware (captureState) failed:', error);
        }
        
        next();
    };
};

/**
 * একটি ইউটিলিটি ফাংশন যা দুটি অবজেক্টের মধ্যে পার্থক্য খুঁজে বের করে
 * @returns {Array} [{ field, oldValue, newValue }]
 */
const getChanges = (before, after) => {
    if (!before || !after) return [];
    const changes = [];
    const allKeys = new Set([...Object.keys(before), ...Object.keys(after)]);

    for (const key of allKeys) {
        if (key === '_id' || key === 'updatedAt' || key === 'password') continue;
        if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
            changes.push({
                field: key,
                oldValue: before[key],
                newValue: after[key],
            });
        }
    }
    return changes;
};


// একটি ডাইনামিক মডেল ফাইন্ডার (উদাহরণ)
function findModelFromRequest(req) {
    if (req.originalUrl.includes('/users/')) return mongoose.model('User');
    if (req.originalUrl.includes('/transactions/')) return mongoose.model('Transaction');
    // ... ইত্যাদি
    return null;
}