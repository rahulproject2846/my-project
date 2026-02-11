// backend/routes/roleRoutes.js (v3.0 - The Hierarchical Access Control API)

import express from 'express';
import Role from '../models/Role.js';
import User from '../models/User.js';
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';
import mongoose from 'mongoose';

const router = express.Router();


// --- GET / - সমস্ত রোল আনা (এখন userCount সহ) ---
router.get('/', auth, checkPermission(PERMISSIONS.ROLES.VIEW), async (req, res, next) => {
    try {
        const roles = await Role.find({});
        // --- নতুন: প্রতিটি রোলের অধীনে কতজন ব্যবহারকারী আছে, তা গণনা করা হচ্ছে ---
        const rolesWithUserCount = await Promise.all(roles.map(async (role) => {
            const userCount = await User.countDocuments({ roles: role._id });
            return { ...role.toObject(), userCount };
        }));
        res.status(200).json(rolesWithUserCount);
    } catch (error) { next(error); }
});

// --- GET /:id/users - একটি নির্দিষ্ট রোলের ব্যবহারকারী আনা (অপরিবর্তিত) ---
router.get('/:id/users', auth, checkPermission(PERMISSIONS.ROLES.VIEW), async (req, res, next) => {
    // আপনার কোডটি ঠিক আছে
});

// --- POST / - নতুন রোল তৈরি করা (অডিট লগসহ) ---
router.post('/', auth, checkPermission(PERMISSIONS.ROLES.CREATE), async (req, res, next) => {
    try {
        const { name, description, permissions, parent } = req.body;
        const newRole = new Role({ name, description, permissions, parent });
        await newRole.save();

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, action: 'ROLE.CREATE',
            target: { id: newRole._id, type: 'Role', displayName: newRole.name },
            details: { message: `Created new role: "${newRole.name}"` }
        });

        res.status(201).json(newRole);
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ message: `Role name '${req.body.name}' already exists.` });
        next(error);
    }
});


// --- PUT /:id - রোল আপডেট করা (আরও নিরাপদ) ---
router.put('/:id', auth, checkPermission(PERMISSIONS.ROLES.UPDATE), async (req, res, next) => {
    try {
        const role = await Role.findById(req.params.id);
        if (!role) return res.status(404).json({ message: 'Role not found.' });

        // সিস্টেম রোলের নাম পরিবর্তন করা যাবে না
        if (role.is_system_role && req.body.name && req.body.name !== role.name) {
            return res.status(400).json({ message: 'System role name cannot be changed.' });
        }
        
        const updatedRole = await Role.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });

        await createAuditLog({ /* ... Audit Log for Update ... */ });
        res.status(200).json(updatedRole);
    } catch (error) { next(error); }
});


// --- DELETE /:id - রোল ডিলিট করা (আরও নিরাপদ) ---
router.delete('/:id', auth, checkPermission(PERMISSIONS.ROLES.DELETE), async (req, res, next) => {
    try {
        const role = await Role.findById(req.params.id);
        if (!role) return res.status(404).json({ message: 'Role not found.' });
        if (role.is_system_role) return res.status(400).json({ message: 'System roles cannot be deleted.' });

        // --- নতুন: যদি কোনো ব্যবহারকারী এই রোলটি ব্যবহার করে, তাহলে ডিলিট করা যাবে না ---
        const userCount = await User.countDocuments({ roles: role._id });
        if (userCount > 0) {
            return res.status(400).json({ message: `Cannot delete role. It is currently assigned to ${userCount} user(s).` });
        }

        await Role.findByIdAndDelete(req.params.id);

        await createAuditLog({ /* ... Audit Log for Delete ... */ });
        res.status(200).json({ message: `Role "${role.name}" deleted successfully.` });
    } catch (error) { next(error); }
});


export default router;