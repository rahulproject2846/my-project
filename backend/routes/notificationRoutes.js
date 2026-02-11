// backend/routes/notificationRoutes.js (v3.0 - The Smart Comms API)
import express from 'express';
import Notification from '../models/Notification.js';
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';
const router = express.Router();
// =========================================================================
// PUBLIC ROUTE - ফ্রন্টএন্ড ওয়েবসাইটের জন্য (এখন আরও বুদ্ধিমান)
// =========================================================================
router.get('/public/active', async (req, res, next) => {
try {
const now = new Date();
// --- নতুন: শিডিউল এবং টার্গেটেড কোয়েরি ---
const query = {
is_active: true,
$or: [ // এই শর্তগুলোর যেকোনো একটি পূরণ হলেই হবে
{ start_time: null, end_time: null }, // কোনো শিডিউল নেই
{ start_time: { $lte: now }, end_time: null }, // শুরু হয়েছে, শেষ হওয়ার তারিখ নেই
{ start_time: { $lte: now }, end_time: { $gte: now } } // বর্তমান সময়সীমার মধ্যে আছে
]
};
const notifications = await Notification.find(query)
.sort({ display_order: 1 })
.select('message_en message_bn link target_audience'); // <-- এখন link এবং audience-ও পাঠানো হচ্ছে
res.status(200).json(notifications);
} catch (error) { next(error); }
});
// =========================================================================
// ADMIN ROUTES - (অডিট লগসহ চূড়ান্ত)
// =========================================================================
router.get('/admin/all', auth, checkPermission(PERMISSIONS.NOTIFICATIONS.VIEW), async (req, res, next) => {
try {
const notifications = await Notification.find({}).sort({ display_order: 1 });
res.status(200).json(notifications);
} catch (error) { next(error); }
});
router.post('/admin', auth, checkPermission(PERMISSIONS.NOTIFICATIONS.MANAGE), async (req, res, next) => {
try {
const newNotification = new Notification(req.body);
await newNotification.save();
await createAuditLog({
         actor: { id: req.user.id, username: req.user.username },
         action: 'NOTIFICATION.CREATE',
         target: { id: newNotification._id, type: 'Notification', displayName: newNotification.message_en.substring(0, 20) },
         details: { message: `Created a new notification.` }
    });
    res.status(201).json(newNotification);
} catch (error) { next(error); }
});
router.put('/admin/:id', auth, checkPermission(PERMISSIONS.NOTIFICATIONS.MANAGE), async (req, res, next) => {
try {
const updated = await Notification.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
if (!updated) return res.status(404).json({ message: 'Notification not found.' });
await createAuditLog({ /* ... audit log ... */ });
    res.status(200).json(updated);
} catch (error) { next(error); }
});
router.delete('/admin/:id', auth, checkPermission(PERMISSIONS.NOTIFICATIONS.MANAGE), async (req, res, next) => {
try {
const deleted = await Notification.findByIdAndDelete(req.params.id);
if (!deleted) return res.status(404).json({ message: 'Notification not found.' });
await createAuditLog({ /* ... audit log ... */ });
    res.status(200).json({ message: 'Notification deleted.' });
} catch (error) { next(error); }
});
// --- নতুন: Drag-and-Drop অর্ডারিং-এর জন্য API রুট ---
router.post('/admin/update-order', auth, checkPermission(PERMISSIONS.NOTIFICATIONS.MANAGE), async (req, res, next) => {
try {
const { priorities } = req.body; // [{ id: '...', display_order: 0 }, ...]
code
Code
const updatePromises = priorities.map(p => 
        Notification.findByIdAndUpdate(p.id, { display_order: p.display_order })
    );
    await Promise.all(updatePromises);
    
    await createAuditLog({
         actor: { id: req.user.id, username: req.user.username },
         action: 'NOTIFICATION.ORDER.UPDATE',
         details: { message: 'Reordered notifications display priority.' }
    });

    res.status(200).json({ message: 'Notification order updated.' });
} catch (error) { next(error); }
});
export default router;