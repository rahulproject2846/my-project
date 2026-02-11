// backend/routes/uploadRoutes.js (FINAL FIX)

import express from 'express';
import auth from '../middleware/authMiddleware.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import User from '../models/User.js';

// --- গুরুত্বপূর্ণ: kycUpload সহ সমস্ত আপলোডার ইম্পোর্ট করুন ---
import { newsUpload, gatewayUpload, avatarUpload, kycUpload } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// ==========================================================
// API ROUTES
// ==========================================================

// রুট ১: গেটওয়ে ইমেজ আপলোডের জন্য
router.post(
    '/gateway',
    auth, 
    checkPermission(PERMISSIONS.GATEWAYS.UPDATE),
    gatewayUpload.single('image'),
    async (req, res) => {
        if (!req.file) return res.status(400).json({ message: 'No file selected.' });
        
        try {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'ASSET.UPLOAD.GATEWAY',
                details: { message: `Uploaded new gateway icon: ${req.file.filename}` }
            });
            res.status(201).json({ imageUrl: `/uploads/gateways/${req.file.filename}` });
        } catch (error) {
            res.status(500).json({ message: 'Server error during upload processing.' });
        }
    }
);

// রুট ২: নিউজ ইমেজ আপলোডের জন্য
router.post(
    '/news',
    auth, 
    checkPermission(PERMISSIONS.NEWS.UPDATE),
    newsUpload.single('image'),
    async (req, res) => {
        if (!req.file) {
            return res.status(400).json({ status: 'error', error: 'No file was uploaded or the file type is invalid.' });
        }
        
        try {
            const imageUrl = `/uploads/news/${req.file.filename}`;
            res.status(200).json({ 
                status: 'done',
                uid: req.file.filename,
                name: req.file.originalname,
                url: `${process.env.BACKEND_URL || 'http://localhost:5000'}${imageUrl}`,
                imageUrl: imageUrl 
            });
        } catch (error) {
            res.status(500).json({ status: 'error', error: 'Server error after file upload.' });
        }
    }
);

// রুট ৩: প্রোফাইল অ্যাভাটার আপলোডের জন্য
router.post(
    '/avatar',
    auth,
    avatarUpload.single('image'),
    async (req, res) => {
        if (!req.file) return res.status(400).json({ message: 'No file selected.' });
        
        const imageUrl = `/uploads/avatars/${req.file.filename}`;
        
        try {
            await User.findByIdAndUpdate(req.user.id, { 'profile.avatar_url': imageUrl });
            res.status(201).json({ imageUrl });
        } catch (error) {
            res.status(500).json({ message: 'Server error during avatar upload or user profile update.' });
        }
    }
);

// --- নতুন রুট: KYC ডকুমেন্ট আপলোডের জন্য ---
router.post(
    '/kyc',
    auth,
    kycUpload.single('file'), // 'file' নামটি ফ্রন্টএন্ড থেকে আসা নামের সাথে মিলতে হবে
    (req, res) => {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded or invalid file type.' });
        }
        // ফ্রন্টএন্ডের ব্যবহারের জন্য একটি রিলেটিভ URL পাঠানো হচ্ছে
        res.status(201).json({ fileUrl: `/uploads/kyc/${req.file.filename}` });
    }
);

// এরর হ্যান্ডলিং: multer-এর spezifische এরর হ্যান্ডেল করা
router.use((err, req, res, next) => {
    if (err) {
        return res.status(400).json({ message: err.message });
    }
    next();
});

export default router;
