// backend/routes/currenciesRoutes.js (v2.0 - The Final Secure & Audited Version)

import express from 'express';
import Currency from '../models/Currency.js';
import auth from '../middleware/authMiddleware.js';

// --- **চূড়ান্ত সমাধান:** নতুন পারমিশন সিস্টেম ইম্পোর্ট করা হলো ---
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';

// --- **নতুন:** অডিট লগের জন্য ---
import { createAuditLog } from '../middleware/auditMiddleware.js';


const router = express.Router();


// ==========================================================
// PUBLIC ROUTES
// ==========================================================
router.get('/public/all', async (req, res, next) => {
    try {
        const currencies = await Currency.find({ is_active: true }).sort({ code: 1 });
        res.status(200).json(currencies);
    } catch (error) {
        next(error);
    }
});


// ==========================================================
// ADMIN ROUTES
// ==========================================================

router.get(
    '/admin/all', 
    auth, 
    checkPermission(PERMISSIONS.GATEWAYS.VIEW), // Currency দেখার জন্য Gateways View পারমিশন ব্যবহার করা যেতে পারে
    async (req, res, next) => {
        try {
            const currencies = await Currency.find().sort({ code: 1 });
            res.status(200).json(currencies);
        } catch (error) {
            next(error);
        }
    }
);

router.post(
    '/admin', 
    auth, 
    checkPermission(PERMISSIONS.GATEWAYS.CREATE),
    async (req, res, next) => {
        try {
            const newCurrency = new Currency(req.body);
            await newCurrency.save();

            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'CURRENCY.CREATE',
                target: { id: newCurrency._id, type: 'Currency', displayName: newCurrency.name },
                context: { ipAddress: req.ip },
                details: { message: `Created new currency: ${newCurrency.name} (${newCurrency.code})` }
            });
            
            res.status(201).json(newCurrency);
        } catch (error) {
            if (error.code === 11000) return res.status(400).json({ message: 'Currency code or name already exists.' });
            next(error);
        }
    }
);

router.put(
    '/admin/:id', 
    auth, 
    checkPermission(PERMISSIONS.GATEWAYS.UPDATE),
    async (req, res, next) => {
        try {
            const updatedCurrency = await Currency.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
            if (!updatedCurrency) return res.status(404).json({ message: 'Currency not found.' });

             await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'CURRENCY.UPDATE',
                target: { id: updatedCurrency._id, type: 'Currency', displayName: updatedCurrency.name },
                context: { ipAddress: req.ip },
                details: { message: `Updated currency: ${updatedCurrency.name}` }
            });
            
            res.status(200).json(updatedCurrency);
        } catch (error) {
            next(error);
        }
    }
);

router.delete(
    '/admin/:id', 
    auth, 
    checkPermission(PERMISSIONS.GATEWAYS.DELETE),
    async (req, res, next) => {
        try {
            const deletedCurrency = await Currency.findByIdAndDelete(req.params.id);
            if (!deletedCurrency) return res.status(404).json({ message: 'Currency not found.' });

            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'CURRENCY.DELETE',
                target: { id: deletedCurrency._id, type: 'Currency', displayName: deletedCurrency.name },
                context: { ipAddress: req.ip },
                details: { message: `Deleted currency: ${deletedCurrency.name}` }
            });
            
            res.status(200).json({ message: 'Currency deleted successfully.' });
        } catch (error) {
            next(error);
        }
    }
);


export default router;