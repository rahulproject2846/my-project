// migrate.js (SYNCED WITH NEW USER MODEL)

import mongoose from 'mongoose';
import 'dotenv/config';
import User from './models/User.js';
import Role from './models/Role.js';
import Session from './models/Session.js';

const setupDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('>>> DB Connected for Migration...');

        await Role.deleteMany({});
        await User.deleteMany({});
        await Session.deleteMany({});
        console.log('>>> Old data cleared.');

        const roles = await Role.insertMany([
            { name: 'user', description: 'Regular user', permissions: [] },
            { name: 'super-admin', description: 'System administrator', permissions: ['manage_roles', 'manage_settings'], is_system_role: true }
        ]);
        const superAdminRole = roles.find(r => r.name === 'super-admin');
        console.log('>>> Default roles created.');
        
        // <<--- মূল পরিবর্তন: এখন User মডেলেই পাসওয়ার্ড হ্যাশ হবে ---<<
        const superAdmin = new User({
            username: 'superadmin',
            email: 'superadmin@example.com',
            password: 'password123', // আমরা শুধু প্লেইন টেক্সট পাসওয়ার্ড দেব
            roles: [superAdminRole._id],
            account_status: 'active'
        });
        await superAdmin.save(); // pre-save hook এখানে কাজ করবে
        
        console.log('>>> Super-admin user created: superadmin@example.com / password123');
        console.log('>>> ✅ Migration successful!');
        
    } catch (error) { console.error('>>> ❌ Migration failed:', error); }
    finally { await mongoose.disconnect(); }
};

setupDatabase();