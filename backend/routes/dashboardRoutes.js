// backend/routes/dashboardRoutes.js (v2.0 - The Central Intelligence API)

import express from 'express';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import auth from '../middleware/authMiddleware.js';

// --- **চূড়ান্ত সমাধান:** নতুন পারমিশন সিস্টেম ---
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';

const router = express.Router();

router.get(
    '/stats',
    auth, 
    checkPermission(PERMISSIONS.DASHBOARD.VIEW), // <-- সঠিক পারমিশন
    async (req, res, next) => {
        try {
            const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
            const endDate = req.query.endDate ? new Date(new Date(req.query.endDate).setHours(23, 59, 59, 999)) : new Date();

            const dateMatchQuery = { createdAt: { $gte: startDate, $lte: endDate } };
            
            // --- ডেটা কোয়েরিগুলোকে একত্রিত করে অপটিমাইজ করা হলো ---
            const [stats, dailyData] = await Promise.all([
                // Primary Stats (in a single query)
                Transaction.aggregate([
                    { $match: dateMatchQuery },
                    {
                        $group: {
                            _id: null,
                            totalRevenue: { $sum: "$amount_received" },
                            totalProfit: { $sum: "$profit" }, // <-- নতুন 'profit' ফিল্ড ব্যবহার করা হচ্ছে
                            totalSent: { $sum: "$amount_sent" },
                            pendingCount: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
                            completedCount: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
                            totalCount: { $sum: 1 }
                        }
                    }
                ]),
                // Time-series data
                Transaction.aggregate([
                    { $match: dateMatchQuery },
                    {
                        $group: {
                            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                            revenue: { $sum: "$amount_received" },
                            profit: { $sum: "$profit" }
                        }
                    },
                    { $sort: { _id: 1 } },
                    { $project: { _id: 0, date: '$_id', revenue: '$revenue', profit: '$profit' } }
                ]),
            ]);
            
            const [userStats] = await Promise.all([
                 User.aggregate([
                     {
                         $facet: {
                            "total": [{ $count: "count" }],
                            "newInRange": [{ $match: dateMatchQuery }, { $count: "count" }],
                            "active": [{ $match: { account_status: 'active' } }, { $count: "count" }],
                            "suspended": [{ $match: { account_status: 'suspended' } }, { $count: "count" }]
                         }
                     }
                 ])
            ]);

            // ফলাফলগুলোকে সঠিকভাবে ফরম্যাট করা
            const transactionStats = stats[0] || {};
            const totalTransactions = transactionStats.totalCount || 0;
            const successRate = totalTransactions > 0 ? (transactionStats.completedCount / totalTransactions) * 100 : 0;
            const avgTxValue = totalTransactions > 0 ? (transactionStats.totalRevenue / totalTransactions) : 0;
            
            const finalUserStats = {
                total: userStats[0]?.total[0]?.count || 0,
                newThisPeriod: userStats[0]?.newInRange[0]?.count || 0,
                active: userStats[0]?.active[0]?.count || 0,
                suspended: userStats[0]?.suspended[0]?.count || 0,
            };


            res.status(200).json({
                kpi: {
                    totalRevenue: transactionStats.totalRevenue || 0,
                    totalProfit: transactionStats.totalProfit || 0,
                    newUsers: finalUserStats.newThisPeriod,
                    pendingTransactions: transactionStats.pendingCount || 0,
                    successRate: successRate,
                    avgTxValue: avgTxValue,
                    totalSentAmount: transactionStats.totalSent || 0,
                },
                charts: {
                    dailyPerformance: dailyData,
                },
                leaderboards: {
                    // ডেমো ডেটা, ভবিষ্যতে এগুলোকেও অ্যাগ্রিগেশনে যুক্ত করা হবে
                    topUsers: [],
                    topGateways: []
                },
                userStats: finalUserStats
            });

        } catch (error) {
            console.error('Error fetching dashboard stats:', error);
            next(error); 
        }
    }
);

export default router;