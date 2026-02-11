import express from 'express';
import mongoose from 'mongoose';
import Testimonial from '../models/Testimonial.js';
import Transaction from '../models/Transaction.js';
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';

const router = express.Router();

// =========================================================================
// PUBLIC & USER-FACING ROUTES
// =========================================================================

/**
 * @route   GET /api/testimonials/public/latest_detailed
 * @desc    Get latest 10 featured and approved testimonials for homepage
 * @access  Public
 */
router.get('/public/latest_detailed', async (req, res, next) => {
    try {
        const testimonials = await Testimonial.find({ status: 'approved', is_featured: true })
            .sort({ published_at: -1 })
            .limit(10)
            .populate({ path: 'user', select: 'username profile' }) 
            .populate({
                path: 'exchange_id',
                // --- চূড়ান্ত সমাধান: এখানে amount_sent এবং amount_received যুক্ত করা হয়েছে ---
                select: 'from_gateway to_gateway amount_sent amount_received', 
                populate: [{ path: 'from_gateway', select: 'name symbol' }, { path: 'to_gateway', select: 'name symbol' }]
            })
            .lean();
        res.status(200).json(testimonials);
    } catch (error) { 
        console.error("Error fetching detailed testimonials:", error);
        next(error); 
    }
});

/**
 * @route   GET /api/testimonials/my-testimonials
 * @desc    Get all testimonials submitted by the logged-in user
 * @access  Private
 */
router.get('/my-testimonials', auth, async (req, res, next) => {
    try {
        const testimonials = await Testimonial.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .populate({
                path: 'exchange_id',
                select: 'exchange_id' 
            })
            .lean();
        
        const response = testimonials.map(t => ({
            ...t,
            exchange_id: t.exchange_id ? t.exchange_id.exchange_id : 'N/A'
        }));

        res.status(200).json(response);
    } catch (error) {
        console.error("Error fetching user's testimonials:", error);
        next(error);
    }
});

/**
 * @route   POST /api/testimonials/submit
 * @desc    Submit a new testimonial for a completed transaction
 * @access  Private
 */
router.post('/submit', auth, async (req, res, next) => {
    try {
        const { exchange_id, rating, comment } = req.body;

        if (!exchange_id || !rating || !comment) {
            return res.status(400).json({ message: 'Exchange ID, rating, and comment are required.' });
        }

        const transaction = await Transaction.findOne({ exchange_id: exchange_id, user: req.user.id, status: 'completed' });
        if (!transaction) {
            return res.status(404).json({ message: 'A valid, completed transaction with this ID was not found for your account.' });
        }

        const existingTestimonial = await Testimonial.findOne({ exchange_id: transaction._id });
        if (existingTestimonial) {
            return res.status(400).json({ message: 'Feedback for this transaction has already been submitted.' });
        }
        
        const newTestimonial = new Testimonial({
            user: req.user.id,
            exchange_id: transaction._id,
            rating,
            comment,
            author_name: req.user.username,
            status: 'pending'
        });

        await newTestimonial.save();
        res.status(201).json({ message: 'Testimonial submitted successfully and is awaiting approval.' });
    } catch (error) {
        console.error("Error submitting testimonial:", error);
        next(error);
    }
});

// =========================================================================
// ADMIN ROUTES
// =========================================================================

/**
 * @route   POST /api/testimonials/admin
 * @desc    Admin: Create a new testimonial manually
 * @access  Private/Admin
 */
router.post('/admin', auth, checkPermission(PERMISSIONS.TESTIMONIALS.CREATE), async (req, res, next) => {
    try {
        const { author_name, rating, comment, admin_reply, internal_notes, is_approved, is_featured, is_flagged } = req.body;

        if (!author_name || !rating || !comment) {
            return res.status(400).json({ message: 'Author, rating, and comment are required.' });
        }

        const newTestimonial = new Testimonial({
            user: req.user.id,
            author_name,
            rating,
            comment,
            admin_reply,
            internal_notes,
            is_featured,
            is_flagged,
            status: is_approved ? 'approved' : 'pending',
        });

        if (is_approved) {
            newTestimonial.approved_by = req.user.id;
            newTestimonial.published_at = new Date();
        }

        await newTestimonial.save();
        
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'TESTIMONIAL.CREATE',
            target: { id: newTestimonial._id, type: 'Testimonial' },
            details: { message: `Manually created a new testimonial for author '${author_name}'.` }
        });

        res.status(201).json(newTestimonial);
    } catch (error) {
        console.error("Error creating testimonial manually:", error);
        next(error);
    }
});


/**
 * @route   GET /api/testimonials/admin/all
 * @desc    Admin: Get all testimonials
 * @access  Private/Admin
 */
router.get('/admin/all', auth, checkPermission(PERMISSIONS.TESTIMONIALS.VIEW), async (req, res, next) => {
    try {
        const testimonials = await Testimonial.find({})
            .populate('user', 'username email profile') 
            .populate('approved_by', 'username')
            .sort({ createdAt: -1 })
            .lean(); 
        res.status(200).json(testimonials);
    } catch (error) { next(error); }
});

/**
 * @route   PUT /api/testimonials/admin/:id
 * @desc    Admin: Update a testimonial's details, including status
 * @access  Private/Admin
 */
router.put('/admin/:id', auth, checkPermission(PERMISSIONS.TESTIMONIALS.UPDATE), async (req, res, next) => {
    try {
        const updatePayload = req.body;
        const { id } = req.params;

        if (updatePayload.is_approved === true && !updatePayload.status) {
            updatePayload.status = 'approved';
        } else if (updatePayload.is_approved === false && !updatePayload.status) {
            updatePayload.status = 'pending';
        }
        
        const { status } = updatePayload;

        if (status && !['pending', 'approved', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status provided.' });
        }

        const original = await Testimonial.findById(id);
        if (!original) {
            return res.status(404).json({ message: 'Testimonial not found.' });
        }

        if (status === 'approved' && original.status !== 'approved') {
            updatePayload.approved_by = req.user.id;
            updatePayload.published_at = new Date();
        } else if (status && status !== 'approved') {
            updatePayload.approved_by = null;
            updatePayload.published_at = null;
        }

        const updated = await Testimonial.findByIdAndUpdate(id, { $set: updatePayload }, { new: true });
        
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'TESTIMONIAL.UPDATE',
            target: { id: updated._id, type: 'Testimonial' },
            details: { message: `Updated testimonial. Status is now '${updated.status}'` }
        });
        
        res.status(200).json(updated);
    } catch (error) { 
        console.error("Error updating testimonial:", error);
        next(error); 
    }
});

/**
 * @route   DELETE /api/testimonials/admin/:id
 * @desc    Admin: Delete a testimonial
 * @access  Private/Admin
 */
router.delete('/admin/:id', auth, checkPermission(PERMISSIONS.TESTIMONIALS.DELETE), async (req, res, next) => {
    try {
        const deleted = await Testimonial.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Testimonial not found.' });
        }

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'TESTIMONIAL.DELETE',
            target: { id: req.params.id, type: 'Testimonial' },
            details: { message: `Deleted a testimonial.` }
        });
        
        res.status(200).json({ message: 'Testimonial deleted successfully.' });
    } catch (error) { next(error); }
});

export default router;
