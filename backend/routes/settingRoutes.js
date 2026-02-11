// backend/routes/settingRoutes.js (v3.0 - The Final Secure & Audited Version)
import express from 'express';
import Setting from '../models/Setting.js';
import auth from '../middleware/authMiddleware.js';
// --- চূড়ান্ত সমাধান: নতুন পারমিশন সিস্টেম ইম্পোর্ট করা হলো ---
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
// --- নতুন: অডিট লগের জন্য ---
import { createAuditLog } from '../middleware/auditMiddleware.js';
const router = express.Router();
const SETTINGS_KEY = 'main_settings';
// --- GET / - অ্যাডমিনদের জন্য সমস্ত সেটিংস আনা ---
router.get(
'/',
auth,
checkPermission(PERMISSIONS.SETTINGS.VIEW), // <-- authorizeAdmin-এর পরিবর্তে
async (req, res, next) => {
try {
const settings = await Setting.findOneAndUpdate(
{ key: SETTINGS_KEY },
{ $setOnInsert: { key: SETTINGS_KEY } },
{ new: true, upsert: true, setDefaultsOnInsert: true }
);
res.status(200).json(settings);
} catch (error) {
next(error);
}
}
);
// --- PUT / - অ্যাডমিনদের দ্বারা সেটিংস আপডেট করা ---
router.put(
'/',
auth,
checkPermission(PERMISSIONS.SETTINGS.UPDATE), // <-- authorizeAdmin-এর পরিবর্তে
async (req, res, next) => {
try {
const updatedSettings = await Setting.findOneAndUpdate(
{ key: SETTINGS_KEY },
{ $set: req.body },
{ new: true, runValidators: true } // runValidators যোগ করা হলো
);
// --- **নতুন:** সেটিংস পরিবর্তনের জন্য অডিট লগ তৈরি করা ---
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'SETTINGS.UPDATE',
            target: { id: SETTINGS_KEY, type: 'SystemSettings', displayName: 'Global Settings' },
            context: { ipAddress: req.ip },
            details: {
                message: 'Updated global system settings.',
                // `changes` 필্ডটি যোগ করার জন্য, আমাদের পুরোনো এবং নতুন সেটিংস তুলনা করতে হবে
            }
        });

        res.status(200).json(updatedSettings);
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        next(error);
    }
}
);
// --- GET /public - পাবলিক ওয়েবসাইটের জন্য (কোনো অথেনটিকেশন বা পারমিশন প্রয়োজন নেই) ---
router.get('/public', async (req, res, next) => {
try {
const settings = await Setting.findOne({ key: SETTINGS_KEY }).select(
'general.site_name general.copyright_text general.logo_url general.favicon_url general.seo_title general.seo_description appearance.primary_color'
);
if (!settings) {
// ডিফল্ট অবজেক্ট পাঠানো হচ্ছে
return res.status(200).json({
general: { site_name: 'CrossXact', copyright_text: '© 2025' }
});
}
res.status(200).json(settings);
} catch (error) {
next(error);
}
});
export default router;