import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Session from '../models/Session.js';
import Role from '../models/Role.js';
import auth from '../middleware/authMiddleware.js';
import { createAuditLog } from '../middleware/auditMiddleware.js';
import geoip from 'geoip-lite';

const router = express.Router();

// Helper to ensure a default role exists for new users
const ensureDefaultUserRole = async () => {
    try {
        let userRole = await Role.findOne({ name: 'user' });
        if (!userRole) {
            console.log("Default 'user' role not found. Creating...");
            userRole = new Role({
                name: 'user',
                description: 'Default role for all registered users.',
                permissions: [],
            });
            await userRole.save();
            console.log("'user' role created.");
        }
        return userRole;
    } catch (error) {
        console.error("Critical error in ensureDefaultUserRole:", error);
        return null;
    }
};

// --- POST /login (Upgraded) ---
router.post('/login', async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        const ip = req.ip;
        const userAgent = req.get('User-Agent');
        const geo = geoip.lookup(ip);

        const user = await User.findOne({ email }).select('+password').populate('roles', 'name permissions');

        if (!user || !(await user.comparePassword(password))) {
            const actorInfo = user ? { id: user._id, username: user.username } : { id: null, username: `Attempt for ${email}`};
            
            // লগইন ব্যর্থতার জন্য অডিট লগ - target অবজেক্ট যোগ করা হয়েছে
            await createAuditLog({
                actor: actorInfo,
                action: 'USER.LOGIN.FAILURE',
                // --- এখানে 'target' অবজেক্ট যোগ করা হয়েছে ---
                target: {
                    id: user ? user._id.toString() : email, // ব্যবহারকারী থাকলে আইডি, না থাকলে ইমেল
                    type: 'User',
                    displayName: user ? user.username : email // ব্যবহারকারী থাকলে ইউজারনেম, না থাকলে ইমেল
                },
                // ------------------------------------------
                status: 'FAILURE',
                context: { ipAddress: ip, userAgent },
                details: { message: `Failed login attempt for email: ${email}` }
            });
            return res.status(401).json({ message: 'Invalid credentials.' });
        }

        user.lastLoginAt = new Date();
        user.lastLoginIp = ip; 
        
        const payload = { user: { id: user._id } };
        const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' });
        
        await Promise.all([
            user.save(),
            Session.create({ 
                user: user._id, 
                token, 
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                ipAddress: ip, 
                userAgent,
                geolocation: geo ? { country: geo.country, city: geo.city } : undefined,
            })
        ]);

        // লগইন সফলতার জন্য অডিট লগ
                await createAuditLog({
            actor: { id: user._id, username: user.username }, // <-- সমস্যা এখানে
            action: 'USER.LOGIN.SUCCESS',
            target: { id: user._id.toString(), type: 'User', displayName: user.username },
            context: { ipAddress: ip, userAgent },
            details: { message: `User '${user.username}' logged in.` }
        });

        const permissions = new Set(user.roles.flatMap(role => role.permissions));
        const userForFrontend = { _id: user._id, username: user.username, email: user.email, roles: user.roles.map(r => r.name), permissions: [...permissions], profile: user.profile };
        
        res.json({ token, user: userForFrontend });

    } catch (error) {
        next(error);
    }
});


// --- POST /register (Upgraded) ---
router.post('/register', async (req, res, next) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'All fields are required.' });
        }

        if (await User.findOne({ email })) {
            // রেজিস্ট্রেশন ব্যর্থতার জন্য অডিট লগ (ইমেল বিদ্যমান)
            await createAuditLog({
                actor: { id: null, username: `Attempt for ${email}` },
                action: 'USER.REGISTER.FAILURE',
                context: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
                details: { message: `Registration failed: Email '${email}' already exists.` }
            });
            return res.status(409).json({ message: 'User with this email already exists.' });
        }

        const defaultRole = await ensureDefaultUserRole();
        if (!defaultRole) {
            // রেজিস্ট্রেশন ব্যর্থতার জন্য অডিট লগ (ডিফল্ট রোল নেই)
            await createAuditLog({
                actor: { id: null, username: `Attempt for ${email}` },
                action: 'USER.REGISTER.FAILURE',
                context: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
                details: { message: `Registration failed: Default user role is unavailable.` }
            });
            return res.status(503).json({ message: 'Server setup error: Default user role is unavailable.' });
        }
        
        const newUser = new User({ username, email, password, roles: [defaultRole._id] });
        await newUser.save();
        
        const ip = req.ip;
        const userAgent = req.get('User-Agent');
        const geo = geoip.lookup(ip);
        
        const token = jwt.sign({ user: { id: newUser._id } }, process.env.JWT_SECRET, { expiresIn: '7d' });
        
        await Session.create({ user: newUser._id, token, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), ipAddress: ip, userAgent, geolocation: geo ? { country: geo.country, city: geo.city } : undefined, });
        
        // রেজিস্ট্রেশন সফলতার জন্য অডিট লগ
        await createAuditLog({
            actor: { id: newUser._id, username: newUser.username },
            action: 'USER.REGISTER.SUCCESS',
            context: { ipAddress: ip },
            details: { message: `New user registered: ${newUser.username}` }
        });
        
        const userForFrontend = { _id: newUser._id, username: newUser.username, email: newUser.email, roles: [defaultRole.name], permissions: defaultRole.permissions || [], profile: newUser.profile };

        res.status(201).json({ token, user: userForFrontend, message: 'Registration successful!' });
    } catch (error) {
        // সাধারণ রেজিস্ট্রেশন ত্রুটির জন্য অডিট লগ
        await createAuditLog({
            actor: { id: null, username: `Attempt for ${req.body.email || 'unknown'}` },
            action: 'USER.REGISTER.FAILURE',
            context: { ipAddress: req.ip, userAgent: req.get('User-Agent') },
            details: { message: `Registration failed due to server error: ${error.message}` }
        });
        next(error);
    }
});


// --- POST /logout (Upgraded) ---
router.post('/logout', auth, async (req, res, next) => {
    try {
        const session = await Session.findOne({ token: req.token, user: req.user.id });
        if (session) {
            session.is_active = false;
            session.terminatedAt = new Date();
            await session.save();
        }

        await createAuditLog({
            actor: { id: req.user.id, username: req.user.username },
            action: 'USER.LOGOUT.SUCCESS',
            context: { ipAddress: req.ip },
            details: { message: `User '${req.user.username}' logged out.` }
        });
        
        res.status(200).json({ message: 'Logged out successfully.' });
    } catch (error) {
        next(error);
    }
});


// --- GET /me (Upgraded) ---
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password').populate('roles');
        if (!user) {
            return res.status(404).json({ message: "User not found from token." });
        }
        res.json({ user });
    } catch (error) {
        res.status(500).send('Server Error');
    }
});

export default router;