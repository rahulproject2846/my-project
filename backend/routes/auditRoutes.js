// backend/routes/auditRoutes.js (v3.0 - The Chronicle Vault API)

import express from 'express';
import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import User from '../models/User.js'; // User মডেল ইম্পোর্ট করা হলো
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js'; // নতুন পারমিশন সিস্টেম ইম্পোর্ট করা হলো

const router = express.Router();

// --- GET / - প্রধান অডিট লগ আনার রুট (চূড়ান্ত সংস্করণ) ---
router.get(
    '/', 
    auth, 
    checkPermission(PERMISSIONS.AUDIT_LOGS.VIEW), // সঠিক পারমিশন সেট করা হলো
    async (req, res, next) => {
        try {
            const { page = 1, limit = 15, actorId, action, targetId, startDate, endDate, status } = req.query;
            const skip = (parseInt(page) - 1) * parseInt(limit);
            
            const query = {};
            
            // ফিল্টারগুলো এখন নতুন `AuditLog` মডেল অনুযায়ী
            if (actorId) {
                // actorId একটি ObjectId হলে ব্যবহার করা হবে
                if (mongoose.Types.ObjectId.isValid(actorId)) {
                    query['actor.id'] = new mongoose.Types.ObjectId(actorId);
                } else {
                    // যদি actorId ObjectId না হয়, তাহলে এটি actor.username এর সাথে ম্যাচ করার চেষ্টা করবে
                    query['actor.username'] = new RegExp(actorId, 'i');
                }
            }
            if (action) query.action = new RegExp(action, 'i'); // Partial match-এর জন্য Regex
            if (targetId) query['target.id'] = targetId;
            if (status) query.status = status.toUpperCase(); // স্ট্যাটাসকে আপারকেসে রূপান্তর করা হলো

            if (startDate && endDate) {
                query.createdAt = {
                    $gte: new Date(startDate),
                    // endDate-এর পুরো দিন অন্তর্ভুক্ত করার জন্য
                    $lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)) 
                };
            }

            const [logs, totalLogs] = await Promise.all([
                AuditLog.find(query)
                    // actor-কে আর populate করার প্রয়োজন নেই, কারণ username ইতিমধ্যেই actor অবজেক্টে আছে
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(parseInt(limit))
                    .lean(), // পারফরম্যান্সের জন্য .lean() ব্যবহার করা হলো
                AuditLog.countDocuments(query)
            ]);

            res.json({ 
                logs, 
                totalLogs, 
                currentPage: parseInt(page), 
                totalPages: Math.ceil(totalLogs / parseInt(limit)) 
            });

        } catch (error) {
            console.error("Error fetching audit logs:", error);
            next(error);
        }
    }
);

// --- GET /actors - অ্যাডমিনদের তালিকা আনার রুট (আরও নির্ভরযোগ্য সংস্করণ) ---
router.get('/actors', auth, checkPermission(PERMISSIONS.AUDIT_LOGS.VIEW), async (req, res, next) => {

        try {
            // AuditLog থেকে না নিয়ে, সরাসরি User কালেকশন থেকে অ্যাডমিনদের আনা হচ্ছে
            const adminRole = await mongoose.model('Role').findOne({ name: 'admin' });
            const superAdminRole = await mongoose.model('Role').findOne({ name: 'super-admin' });
            
            if (!adminRole && !superAdminRole) {
                return res.json([]);
            }
            
            const admins = await User.find({
                roles: { $in: [adminRole?._id, superAdminRole?._id].filter(Boolean) }
            }).select('id username').lean(); // .lean() ব্যবহার করা হলো
            
            res.json(admins);
        } catch (error) {
            console.error("Error fetching admin actors:", error);
            next(error);
        }
    }
);

// --- GET /actions - অ্যাকশনের তালিকা আনার রুট (নাম পরিবর্তন) ---
router.get('/actions', auth, checkPermission(PERMISSIONS.AUDIT_LOGS.VIEW), async (req, res, next) => {
    
        try {
            // 'actionType'-এর পরিবর্তে নতুন 'action' ফিল্ড থেকে আনা হচ্ছে
            const actions = await AuditLog.distinct('action');
            res.json(actions.sort());
        } catch (error) {
            next(error);
        }
    }
);

export default router;
