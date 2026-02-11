// backend/routes/newsRoutes.js (v3.1 - Reverted to Direct Upload)

import express from 'express';
import News from '../models/News.js';
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';
import { newsUpload } from '../middleware/uploadMiddleware.js'; // <-- আপলোড মিডলওয়্যার ইম্পোর্ট করা হয়েছে

const router = express.Router();

// --- PUBLIC ROUTES (অপরিবর্তিত) ---
router.get('/public/latest', async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit) || 5;
        const latestNews = await News.find({ 
            is_active: true,
            publish_at: { $lte: new Date() }
            })
            .populate('author', 'profile.full_name username') 
            .sort({ publish_at: -1 })
            .limit(limit)
            .lean();
        res.status(200).json(latestNews);
    } catch (error) { next(error); }
});

router.get('/public/slug/:slug', async (req, res, next) => {
    try {
        const { slug } = req.params;
        const news = await News.findOne({ 
            slug: slug, 
            is_active: true,
            publish_at: { $lte: new Date() }
        }).populate('author', 'profile.full_name username').lean();

        if (!news) {
            return res.status(404).json({ message: 'News article not found with this slug.' });
        }
        res.status(200).json(news);
    } catch (error) {
        next(error);
    }
});

router.get('/public/id/:id', async (req, res, next) => {
    try {
        const { id } = req.params;
        const news = await News.findOne({ 
            _id: id, 
            is_active: true,
            publish_at: { $lte: new Date() }
        }).populate('author', 'profile.full_name username').lean();

        if (!news) {
            return res.status(404).json({ message: 'News article not found with this ID.' });
        }
        res.status(200).json(news);
    } catch (error) {
        next(error);
    }
});


// --- ADMIN ROUTES ---
router.get('/admin/all', auth, checkPermission(PERMISSIONS.NEWS.VIEW), async (req, res, next) => {
    try {
        const allNews = await News.find({})
            .populate('author', 'username')
            .sort({ createdAt: -1 })
            .lean();
        res.status(200).json(allNews);
    } catch (error) { next(error); }
});

// POST রুটে newsUpload মিডলওয়্যার পুনরায় যোগ করা হয়েছে
router.post(
    '/admin', 
    auth, 
    checkPermission(PERMISSIONS.NEWS.CREATE), 
    newsUpload.single('image'), // <-- পরিবর্তন
    async (req, res, next) => {
    try {
        const postData = { ...req.body };

        // req.file থেকে ইমেজ URL তৈরি করার লজিক পুনরায় যোগ করা হয়েছে
        if (req.file) {
            const imageUrl = `/${req.file.path.replace(/\\/g, '/').replace('public/', '')}`;
            postData.image_url = imageUrl;
        }

        const newNews = new News({
            ...postData,
            author: req.user.id
        });
        
        // সংস্করণ ইতিহাস যোগ করা
        if(newNews.content) {
            newNews.versions.push({
                version: 1,
                content: newNews.content,
                savedBy: req.user.id,
                savedAt: new Date(),
            });
        }

        const savedNews = await newNews.save();
        
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'NEWS.CREATE',
            target: { id: savedNews._id, type: 'News', displayName: savedNews.title },
            details: { message: `Created new article: "${savedNews.title}"` }
        });
        
        res.status(21).json(savedNews);

    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ message: 'A news article with this title/slug already exists.' });
        next(error);
    }
});

// PUT রুটে newsUpload মিডলওয়্যার পুনরায় যোগ করা হয়েছে
router.put(
    '/admin/:id', 
    auth, 
    checkPermission(PERMISSIONS.NEWS.UPDATE), 
    newsUpload.single('image'), // <-- পরিবর্তন
    async (req, res, next) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };

        // req.file থেকে ইমেজ URL আপডেট করার লজিক পুনরায় যোগ করা হয়েছে
        if (req.file) {
            const imageUrl = `/${req.file.path.replace(/\\/g, '/').replace('public/', '')}`;
            updateData.image_url = imageUrl;
        } else if (updateData.image_url === 'null' || updateData.image_url === '') {
            // ছবি সরানোর জন্য
            updateData.image_url = '';
        }

        const originalNews = await News.findById(id);
        if (!originalNews) return res.status(404).json({ message: 'News article not found.' });

        const updateOperations = { $set: updateData };

        // সংস্করণ ইতিহাস যোগ করার জন্য সঠিক লজিক
        if (updateData.content && updateData.content !== originalNews.content) {
            const newVersionNumber = (originalNews.versions.length || 0) + 1;
            updateOperations.$push = {
                versions: {
                    version: newVersionNumber,
                    content: originalNews.content, // পুরোনো কন্টেন্ট সেভ করা হচ্ছে
                    savedBy: req.user.id,
                    savedAt: new Date()
                }
            };
        }

        const updatedNews = await News.findByIdAndUpdate(id, updateOperations, { new: true, runValidators: true });
        
        if (!updatedNews) {
            return res.status(404).json({ message: 'News article not found.' });
        }
        
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'NEWS.UPDATE',
            target: { id: updatedNews._id, type: 'News', displayName: updatedNews.title },
            details: { message: `Updated article: "${updatedNews.title}"` }
        });
        
        res.status(200).json(updatedNews);

    } catch (error) {
        next(error);
    }
});


// DELETE রুট (অপরিবর্তিত)
router.delete('/admin/:id', auth, checkPermission(PERMISSIONS.NEWS.DELETE), async (req, res, next) => {
    try {
        const deletedNews = await News.findByIdAndDelete(req.params.id);
        if (!deletedNews) return res.status(404).json({ message: 'News article not found.' });
        
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'NEWS.DELETE',
            target: { id: req.params.id, type: 'News', displayName: deletedNews.title },
            details: { message: `Deleted article: "${deletedNews.title}"` }
        });

        res.status(200).json({ message: 'News article deleted successfully.' });
    } catch (error) { next(error); }
});

export default router;