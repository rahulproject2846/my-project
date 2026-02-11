import User from '../models/User.js'; // এটা দরকার হবে না যদি req.user যথেষ্ট হয়
import { PERMISSIONS } from '../config/permissions.js';

export const checkPermission = (requiredPermissions) => {
    return async (req, res, next) => {
        const permissionsToCheck = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];

        console.log(`\n[PERMISSION GUARD] ----------------------------`);
        console.log(`[PERMISSION GUARD] Route requires permission(s):`, permissionsToCheck);

        if (!req.user || !req.user.permissions || !Array.isArray(req.user.permissions)) {
            // এটি সাধারণত auth middleware ব্যর্থ হলে ঘটে।
            // যদি auth middleware সফল হয়, তবে req.user এ সকল permission থাকবে।
            console.error(`[PERMISSION GUARD] FAIL: User object or permissions array not found in request.`);
            return res.status(401).json({ message: 'Authentication required, or user permissions could not be loaded.' });
        }

        const userRoles = req.user.roles; // authMiddleware থেকে প্রাপ্ত roles
        const userPermissions = new Set(req.user.permissions); // authMiddleware থেকে প্রাপ্ত permissions

        console.log(`[PERMISSION GUARD] User roles from auth middleware: [${userRoles.join(', ')}]`);
        console.log(`[PERMISSION GUARD] User has total ${userPermissions.size} unique permissions from auth middleware.`);

        // --- সুপার-অ্যাডমিন বাইপাস ---
        if (userRoles.includes('super-admin')) {
            console.log(`[PERMISSION GUARD] ACCESS GRANTED: User is a Super Admin. Bypassing check.`);
            console.log(`[PERMISSION GUARD] --------------------------------\n`);
            return next();
        }

        const hasPermission = permissionsToCheck.some(p => userPermissions.has(p));

        if (hasPermission) {
            console.log(`[PERMISSION GUARD] ACCESS GRANTED: User has the required permission.`);
            console.log(`[PERMISSION GUARD] --------------------------------\n`);
            return next();
        } else {
            console.warn(`[PERMISSION GUARD] ACCESS DENIED: User is missing permissions.`);
            console.log(`[PERMISSION GUARD] --------------------------------\n`);
            return res.status(403).json({ 
                message: 'Forbidden: You do not have the necessary permissions.',
                required: permissionsToCheck,
            });
        }
    };
};