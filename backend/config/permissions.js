// backend/config/permissions.js (v2.1 - Simplified Structure)

export const PERMISSIONS = {
    
    // --- DASHBOARD ---
    DASHBOARD: {
        VIEW: 'dashboard:view', // ড্যাশবোর্ড দেখার অনুমতি
    },

    // --- USER MANAGEMENT ---
    USERS: {
        VIEW:   'users:view',     // ব্যবহারকারীদের তালিকা দেখা
        CREATE: 'users:create',   // নতুন ব্যবহারকারী তৈরি করা
        UPDATE: 'users:update',   // ব্যবহারকারীর তথ্য আপডেট করা
        DELETE: 'users:delete',   // ব্যবহারকারী ডিলিট করা
        MANAGE_ROLES: 'users:manage_roles', // ব্যবহারকারীকে রোল assign/remove করা
    },
    
    // --- ROLE & PERMISSION MANAGEMENT ---
    ROLES: {
        VIEW:   'roles:view',
        CREATE: 'roles:create',
        UPDATE: 'roles:update',
        DELETE: 'roles:delete',
    },

    // --- TRANSACTION MANAGEMENT ---
    TRANSACTIONS: {
        VIEW:   'transactions:view',
        UPDATE: 'transactions:update', // শুধুমাত্র স্ট্যাটাস, নোট ইত্যাদি আপডেট করা
        DELETE: 'transactions:delete', // খুব ঝুঁকিপূর্ণ, শুধুমাত্র super-admin-এর জন্য
    },
    
    // --- ECONOMIC ENGINE (Gateways & Pairs) ---
    GATEWAYS: {
        VIEW:   'gateways:view',
        CREATE: 'gateways:create',
        UPDATE: 'gateways:update',
        DELETE: 'gateways:delete',
    },
    PAIRS: {
        VIEW:   'pairs:view',
        CREATE: 'pairs:create',
        UPDATE: 'pairs:update',
        DELETE: 'pairs:delete',
    },
    
    // --- CONTENT MANAGEMENT (News, Testimonials, etc.) ---
    NEWS: {
        VIEW:   'news:view',
        CREATE: 'news:create',
        UPDATE: 'news:update',
        DELETE: 'news:delete',
        PUBLISH: 'news:publish', // Approve বা Publish করার আলাদা পারমিশন
    },
    TESTIMONIALS: {
        VIEW:   'testimonials:view',
        UPDATE: 'testimonials:update', // যেমন, reply দেওয়া, approve করা
        DELETE: 'testimonials:delete',
    },
    
    // --- NOTIFICATION & SETTINGS ---
    NOTIFICATIONS: {
        VIEW:   'notifications:view',
        MANAGE: 'notifications:manage', // Create, Update, Delete
    },
    SETTINGS: {
        VIEW:   'settings:view',
        UPDATE: 'settings:update', // সমস্ত সেটিংস পরিবর্তন করার অনুমতি
    },
    
    // --- SYSTEM & AUDIT ---
    AUDIT_LOGS: {
        VIEW: 'audit_logs:view',
    },
    SYSTEM: {
        VIEW_HEALTH: 'system:view_health',
        PERFORM_BACKUP: 'system:perform_backup',
        PERFORM_RESTORE: 'system:perform_restore', // অত্যন্ত ঝুঁকিপূর্ণ
    },

};