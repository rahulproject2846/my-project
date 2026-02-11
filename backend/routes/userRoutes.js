import express from 'express';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Session from '../models/Session.js';
import Role from '../models/Role.js';
import auth from '../middleware/authMiddleware.js';
import { checkPermission } from '../middleware/permissionMiddleware.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';
import { PERMISSIONS } from '../config/permissions.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

// --- GET ROUTES ---
router.get('/paged', auth, checkPermission(PERMISSIONS.USERS.VIEW), async (req, res, next) => {
    try {
        const { page = 1, limit = 10, search, roles, status, registrationDateStart, registrationDateEnd, lastLoginDateStart, lastLoginDateEnd } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const query = {};

        if (search) {
            query.$or = [{ username: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
        }
        if (roles && roles.length > 0) {
            const roleDocs = await Role.find({ name: { $in: roles } }).select('_id');
            if (roleDocs.length > 0) query.roles = { $in: roleDocs.map(r => r._id) };
        }
        if (status && status.length > 0) {
            query.account_status = { $in: status };
        }
        if (registrationDateStart && registrationDateEnd) {
            query.createdAt = { $gte: new Date(registrationDateStart), $lte: new Date(registrationDateEnd + 'T23:59:59.999Z') };
        }
        if (lastLoginDateStart && lastLoginDateEnd) {
            query.lastLoginAt = { $gte: new Date(lastLoginDateStart), $lte: new Date(lastLoginDateEnd + 'T23:59:59.999Z') };
        }
        
        const [users, totalUsers] = await Promise.all([
            User.find(query).populate('roles', 'name').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).select('-password'),
            User.countDocuments(query)
        ]);
        
        res.json({ users, totalUsers, totalPages: Math.ceil(totalUsers / parseInt(limit)), currentPage: parseInt(page) });
    } catch (error) {
        next(error);
    }
});

router.get('/:id/sessions', auth, checkPermission(PERMISSIONS.USERS.VIEW), async (req, res, next) => {
    try {
        const sessions = await Session.find({ userId: req.params.id }).sort({ createdAt: -1 }).limit(10);
        res.json(sessions);
    } catch (error) {
        next(error);
    }
});

router.get('/:id/summary', auth, checkPermission(PERMISSIONS.USERS.VIEW), async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).select('username email profile account_status createdAt');
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }
        res.json({ user });
    } catch (error) {
        next(error);
    }
});


// --- POST, PUT, DELETE ROUTES (ADMIN) ---
router.post('/admin', auth, checkPermission(PERMISSIONS.USERS.CREATE), async (req, res, next) => {
    try {
        const { username, email, password, role, is_active, is_verified, profile } = req.body;
        
        if (await User.findOne({ email })) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.CREATE',
                status: 'FAILURE',
                details: { message: `Admin failed to create user: Email ${email} already exists.` }
            });
            return res.status(409).json({ message: 'User with this email already exists.' });
        }
        
        const assignedRole = await Role.findOne({ name: (role || 'user').toLowerCase() });
        if (!assignedRole) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.CREATE',
                status: 'FAILURE',
                details: { message: `Admin failed to create user: Role '${role || 'user'}' not found.` }
            });
            return res.status(404).json({ message: `Role '${role || 'user'}' not found.` });
        }
        
        const newUser = new User({
            username,
            email,
            password,
            roles: [assignedRole._id],
            account_status: is_active ? 'active' : 'suspended',
            is_verified: {
                email: is_verified?.email || false,
                phone: is_verified?.phone || false
            },
            profile: profile || {}
        });

        await newUser.save();

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.CREATE',
            status: 'SUCCESS',
            target: { id: newUser._id.toString(), type: 'User', displayName: newUser.username },
            details: { message: `Admin '${req.user.username}' created new user '${newUser.username}'.` }
        });
        
        const populatedUser = await User.findById(newUser._id).populate('roles', 'name');
        res.status(201).json(populatedUser);

    } catch (error) {
        if (error.name === 'ValidationError') {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.CREATE',
                status: 'FAILURE',
                details: { message: `Admin failed to create user (validation error): ${error.message}` }
            });
            return res.status(400).json({ message: error.message });
        }
        next(error);
    }
});


router.put('/:id', auth, checkPermission(PERMISSIONS.USERS.UPDATE), async (req, res, next) => {
    try {
        const updatePayload = req.body;
        const userToUpdate = await User.findById(req.params.id).populate('roles');
        if (!userToUpdate) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.UPDATE',
                status: 'FAILURE',
                target: { id: req.params.id, type: 'User', displayName: 'Unknown' },
                details: { message: `Admin failed to update user: User ID ${req.params.id} not found.` }
            });
            return res.status(404).json({ message: "User not found." });
        }

        const oldData = { ...userToUpdate.toObject() };
        const updateData = {};
        const changes = [];

        // Track changes for auditing
        const fieldsToTrack = ['username', 'email', 'phone', 'address', 'adminNotes'];
        fieldsToTrack.forEach(field => {
            // Ensure nested profile fields are handled for updates
            if (field === 'profile' && updatePayload.profile) {
                for (const profileKey in updatePayload.profile) {
                    if (updatePayload.profile[profileKey] !== oldData.profile?.[profileKey]) {
                        updateData[`profile.${profileKey}`] = updatePayload.profile[profileKey];
                        changes.push(`'profile.${profileKey}' from '${oldData.profile?.[profileKey]}' to '${updatePayload.profile[profileKey]}'`);
                    }
                }
            } else if (updatePayload[field] !== undefined && updatePayload[field] !== oldData[field]) {
                updateData[field] = updatePayload[field];
                changes.push(`'${field}' from '${oldData[field]}' to '${updateData[field]}'`);
            }
        });

        // Handle is_verified object update
        if (updatePayload.is_verified !== undefined) {
            if (typeof updatePayload.is_verified === 'boolean') {
                const newStatus = updatePayload.is_verified;
                if (newStatus !== oldData.is_verified.email) {
                    updateData['is_verified.email'] = newStatus;
                    changes.push(`'is_verified.email' from '${oldData.is_verified.email}' to '${newStatus}'`);
                }
            } else if (typeof updatePayload.is_verified === 'object') {
                for (const key in updatePayload.is_verified) {
                    if (updatePayload.is_verified[key] !== oldData.is_verified?.[key]) {
                        updateData[`is_verified.${key}`] = updatePayload.is_verified[key];
                        changes.push(`'is_verified.${key}' from '${oldData.is_verified?.[key]}' to '${updatePayload.is_verified[key]}'`);
                    }
                }
            }
        }

        if (updatePayload.is_active !== undefined) {
            const newStatus = updatePayload.is_active ? 'active' : 'suspended';
            if (newStatus !== oldData.account_status) {
                updateData.account_status = newStatus;
                changes.push(`status from '${oldData.account_status}' to '${newStatus}'`);
            }
        }
        
        if (updatePayload.role) {
            const newRoleDoc = await Role.findOne({ name: updatePayload.role });
            const oldRoleName = userToUpdate.roles[0]?.name || 'N/A';
            if (newRoleDoc && oldRoleName !== newRoleDoc.name) {
                updateData.roles = [newRoleDoc._id];
                changes.push(`role from '${oldRoleName}' to '${newRoleDoc.name}'`);
            }
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(200).json(userToUpdate);
        }

        const updatedUser = await User.findByIdAndUpdate(req.params.id, { $set: updateData }, { new: true, runValidators: true }).populate('roles', 'name');

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.UPDATE',
            status: 'SUCCESS',
            target: { id: updatedUser._id.toString(), type: 'User', displayName: updatedUser.username },
            details: { message: `Admin updated user '${updatedUser.username}': ${changes.join(', ')}.` }
        });

        res.json(updatedUser);
    } catch (error) {
        console.error("Error updating user:", error);
        next(error);
    }
});

router.delete('/admin/:id', auth, checkPermission(PERMISSIONS.USERS.DELETE), async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).populate('roles', 'name');
        if (!user) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.DELETE',
                status: 'FAILURE',
                target: { id: req.params.id, type: 'User', displayName: 'Unknown' },
                details: { message: `Admin failed to delete user: User ID ${req.params.id} not found.` }
            });
            return res.status(404).json({ message: 'User not found.' });
        }
        
        if (user.roles.some(role => role.name === 'super-admin')) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.DELETE',
                status: 'FAILURE',
                target: { id: user._id.toString(), type: 'User', displayName: user.username },
                details: { message: `Admin failed to delete user '${user.username}': Cannot delete a Super Admin account.` }
            });
            return res.status(403).json({ message: 'Cannot delete a Super Admin account.' });
        }

        const deletedUsername = user.username;
        const deletedId = user._id;
        
        await User.findByIdAndDelete(req.params.id);

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.DELETE',
            status: 'SUCCESS',
            target: { id: deletedId.toString(), type: 'User', displayName: deletedUsername },
            details: { message: `Admin permanently deleted user '${deletedUsername}'.` }
        });

        res.json({ message: 'User deleted successfully.' });
    } catch (error) {
        console.error("Error deleting user:", error);
        next(error);
    }
});

// --- BULK ACTION ROUTES ---
router.post('/bulk-action', auth, checkPermission(PERMISSIONS.USERS.UPDATE), async (req, res, next) => {
    try {
        const { userIds, action } = req.body;
        if (!userIds || !Array.isArray(userIds) || userIds.length === 0 || !action || !action.type || action.payload === undefined) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.BULK_UPDATE',
                status: 'FAILURE',
                details: { message: `Admin failed bulk action: Invalid input.` }
            });
            return res.status(400).json({ message: 'User IDs and a valid action are required.' });
        }
        let updateOperation = {};
        if (action.type === 'status') {
            updateOperation = { $set: { account_status: action.payload } };
        } else if (action.type === 'role') {
            const role = await Role.findOne({ name: action.payload });
            if (!role) {
                await createAuditLog({
                    actor: { id: req.user.id, username: req.user.username },
                    action: 'USER.BULK_UPDATE',
                    status: 'FAILURE',
                    details: { message: `Admin failed bulk action: Role '${action.payload}' not found.` }
                });
                return res.status(404).json({ message: `Role '${action.payload}' not found.` });
            }
            updateOperation = { $set: { roles: [role._id] } };
        } else if (action.type === 'verify_email') {
            updateOperation = { $set: { 'is_verified.email': action.payload } };
        } else if (action.type === 'verify_phone') {
            updateOperation = { $set: { 'is_verified.phone': action.payload } };
        } else {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.BULK_UPDATE',
                status: 'FAILURE',
                details: { message: `Admin failed bulk action: Invalid action type '${action.type}'.` }
            });
            return res.status(400).json({ message: 'Invalid bulk action type.' });
        }

        const result = await User.updateMany({ _id: { $in: userIds.map(id => new mongoose.Types.ObjectId(id)) } }, updateOperation);

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.BULK_UPDATE',
            status: 'SUCCESS',
            target: { id: `${userIds.length} users`, type: 'BulkOperation' },
            details: { message: `Admin applied action '${action.type}' with payload '${action.payload}' to ${result.modifiedCount} users.` }
        });
        
        res.json({ message: 'Bulk action applied successfully.', modifiedCount: result.modifiedCount });
    } catch (error) {
        console.error("Error in bulk action:", error);
        next(error);
    }
});

router.post('/bulk-delete', auth, checkPermission(PERMISSIONS.USERS.DELETE), async (req, res, next) => {
    try {
        const { userIds } = req.body;
        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.BULK_DELETE',
                status: 'FAILURE',
                details: { message: `Admin failed bulk delete: No user IDs provided.` }
            });
            return res.status(400).json({ message: 'User IDs are required for bulk delete.' });
        }

        const superAdminRole = await Role.findOne({ name: 'super-admin' });
        if (superAdminRole) {
            const superAdminsInBatch = await User.find({ _id: { $in: userIds }, roles: superAdminRole._id });
            if (superAdminsInBatch.length > 0) {
                const superAdminUsernames = superAdminsInBatch.map(u => u.username).join(', ');
                await createAuditLog({
                    actor: { id: req.user.id, username: req.user.username },
                    action: 'USER.BULK_DELETE',
                    status: 'FAILURE',
                    target: { id: `${userIds.length} users`, type: 'BulkOperation' },
                    details: { message: `Admin failed bulk delete: Cannot delete Super Admin accounts: ${superAdminUsernames}.` }
                });
                return res.status(403).json({ message: `Cannot delete Super Admin accounts: ${superAdminUsernames}.` });
            }
        }

        const result = await User.deleteMany({ _id: { $in: userIds.map(id => new mongoose.Types.ObjectId(id)) } });

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.BULK_DELETE',
            status: 'SUCCESS',
            target: { id: `${result.deletedCount} users`, type: 'BulkOperation' },
            details: { message: `Admin deleted ${result.deletedCount} users.` }
        });

        res.json({ message: 'Selected users deleted successfully.', deletedCount: result.deletedCount });
    } catch (error) {
        console.error("Error in bulk delete:", error);
        next(error);
    }
});

router.post('/:id/force-password-reset', auth, checkPermission(PERMISSIONS.USERS.UPDATE), async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.PASSWORD_RESET_FORCE',
                status: 'FAILURE',
                target: { id: req.params.id, type: 'User', displayName: 'Unknown' },
                details: { message: `Admin failed to force password reset: User ID ${req.params.id} not found.` }
            });
            return res.status(404).json({ message: 'User not found.' });
        }
        
        const tempPassword = Math.random().toString(36).slice(-8);
        user.password = tempPassword;
        await user.save();
        
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.PASSWORD_RESET_FORCE',
            status: 'SUCCESS',
            target: { id: user._id.toString(), type: 'User', displayName: user.username },
            details: { message: `Admin forced a password reset for user '${user.username}'.` }
        });

        res.json({ message: `Password reset successfully for '${user.username}'.`, tempPassword });
    } catch (error) {
        console.error("Error forcing password reset:", error);
        next(error);
    }
});

router.post('/bulk-import', auth, checkPermission(PERMISSIONS.USERS.CREATE), async (req, res, next) => {
    try {
        const { users } = req.body;
        if (!users || !Array.isArray(users) || users.length === 0) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.BULK_IMPORT',
                status: 'FAILURE',
                details: { message: `Admin failed bulk import: No user data provided.` }
            });
            return res.status(400).json({ message: 'No user data provided.' });
        }
        const defaultRole = await Role.findOne({ name: 'user' });
        if (!defaultRole) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.BULK_IMPORT',
                status: 'FAILURE',
                details: { message: `Admin failed bulk import: Default user role not found.` }
            });
            return res.status(500).json({ message: 'Default user role not found.' });
        }
        const createdUsers = [];
        const errors = [];
        for (const userData of users) {
            try {
                if (await User.findOne({ email: userData.email })) {
                    errors.push({ email: userData.email, reason: 'Email already exists.' });
                    continue;
                }
                const newUser = new User({
                    username: userData.username,
                    email: userData.email,
                    password: userData.password,
                    roles: [defaultRole._id],
                    account_status: 'active'
                });
                await newUser.save();
                createdUsers.push(userData.email);
            } catch (validationError) {
                errors.push({ email: userData.email, reason: validationError.message });
            }
        }
        if (createdUsers.length > 0) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'USER.BULK_IMPORT',
                status: 'SUCCESS',
                target: { id: `${createdUsers.length} users`, type: 'BulkOperation' },
                details: { message: `Admin successfully imported ${createdUsers.length} users from CSV.` }
            });
        }
        if (errors.length > 0) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username }, 
                action: 'USER.BULK_IMPORT',
                status: 'PARTIAL_SUCCESS',
                details: { message: `Admin completed bulk import with ${errors.length} errors.`, errors: errors.map(e => ({ email: e.email, reason: e.reason })) }
            });
        }
        res.status(201).json({
            message: 'Bulk import process completed.',
            successful_imports: createdUsers.length,
            failed_imports: errors.length,
            errors: errors
        });
    } catch (error) {
        console.error("Error in bulk import:", error);
        next(error);
    }
});


// --- PUBLIC PROFILE & KYC ROUTES ---
router.put('/profile/details', auth, async (req, res, next) => {
    try {
        const { full_name, phone_number } = req.body;
        
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            {
                'profile.full_name': full_name,
                'profile.phone.number': phone_number,
            },
            { new: true, runValidators: true }
        ).select('-password');

        if (!updatedUser) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.PROFILE.UPDATE_DETAILS',
                status: 'FAILURE',
                details: { message: `User failed to update own profile: User ID ${req.user.id} not found.` }
            });
            return res.status(404).json({ message: 'User not found.' });
        }

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.PROFILE.UPDATE_DETAILS',
            status: 'SUCCESS',
            target: { id: updatedUser._id.toString(), type: 'User', displayName: updatedUser.username },
            details: { message: `User updated own profile details.` }
        });
        res.status(200).json(updatedUser);
    } catch (error) {
        console.error("Error updating user profile details:", error);
        next(error);
    }
});

router.delete('/profile/avatar', auth, async (req, res, next) => {
    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            { $set: { 'profile.avatar_url': '' } },
            { new: true }
        ).select('-password');
        
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'USER.PROFILE.AVATAR_DELETE',
            status: 'SUCCESS',
            target: { id: updatedUser._id.toString(), type: 'User', displayName: updatedUser.username },
            details: { message: `User deleted own profile avatar.` }
        });

        res.status(200).json({ message: 'Avatar removed successfully.', user: updatedUser });
    } catch (error) {
        console.error("Error deleting user avatar:", error);
        next(error);
    }
});

router.put('/profile/change-password', auth, async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        if (!currentPassword || !newPassword) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.PROFILE.UPDATE_PASSWORD',
                status: 'FAILURE',
                details: { message: `User failed to change own password: Missing current or new password.` }
            });
            return res.status(400).json({ message: 'Please provide both current and new passwords.' });
        }

        const user = await User.findById(req.user.id).select('+password');
        if (!user) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.PROFILE.UPDATE_PASSWORD',
                status: 'FAILURE',
                details: { message: `User failed to change own password: User ID ${req.user.id} not found.` }
            });
            return res.status(404).json({ message: 'User not found.' });
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.PROFILE.UPDATE_PASSWORD',
                status: 'FAILURE',
                details: { message: `User failed to change own password: Incorrect current password.` }
            });
            return res.status(401).json({ message: 'Incorrect current password.' });
        }

        user.password = newPassword;
        await user.save();

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username }, 
            action: 'USER.PROFILE.UPDATE_PASSWORD',
            status: 'SUCCESS',
            target: { id: user._id.toString(), type: 'User', displayName: user.username },
            details: { message: `User changed own password.` }
        });

        res.status(200).json({ message: 'Password changed successfully!' });

    } catch (error) {
        console.error("Error changing user password:", error);
        next(error);
    }
});

// --- নতুন KYC সাবমিশন রুট ---
router.post('/kyc/submit', auth, async (req, res, next) => {
    try {
        const { 
            full_name, 
            date_of_birth, 
            street, 
            city, 
            country, 
            national_id_front, 
            national_id_back 
        } = req.body;

        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            {
                'profile.full_name': full_name,
                'profile.date_of_birth': date_of_birth,
                'profile.address.street': street,
                'profile.address.city': city,
                'profile.address.country': country,
                'kyc_documents.national_id_front': national_id_front,
                'kyc_documents.national_id_back': national_id_back,
                'kyc_status': 'PENDING_REVIEW',
            },
            { new: true, runValidators: true }
        ).select('-password');
        
        if (!updatedUser) {
            await createAuditLog({
                actor: { id: req.user.id, username: req.user.username },
                action: 'USER.KYC.SUBMIT',
                status: 'FAILURE',
                details: { message: `User failed to submit KYC: User ID ${req.user.id} not found.` }
            });
            return res.status(404).json({ message: 'User not found.' });
        }

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'USER.KYC.SUBMIT',
            status: 'SUCCESS',
            target: { id: updatedUser._id.toString(), type: 'User', displayName: updatedUser.username },
            details: { message: `User submitted KYC for review.` }
        });
        
        res.status(200).json(updatedUser);
    } catch (error) {
        console.error("Error submitting KYC data:", error);
        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'USER.KYC.SUBMIT',
            status: 'FAILURE',
            details: { message: `User failed to submit KYC (validation error): ${error.message}` }
        });
        next(error);
    }
});


export default router;