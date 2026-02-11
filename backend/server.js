// backend/server.js (v4.6 - Final Simplified CORS)

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';
import { Server } from 'socket.io';

// --- গুরুত্বপূর্ণ: ডেটাবেস মডেলগুলোকে সবকিছুর আগে ইম্পোর্ট করা ---
import './models/Role.js';
import './models/User.js';
import './models/Currency.js';
import './models/News.js';
import './models/Testimonial.js';
import './models/Gateway.js';
import './models/ExchangePair.js';
import './models/Session.js';
import './models/AuditLog.js';

// --- রাউট ফাইলগুলো ইম্পোর্ট করা ---
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import roleRoutes from './routes/roleRoutes.js';
import gatewayRoutes from './routes/gatewayRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import testimonialRoutes from './routes/testimonialRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import currenciesRoutes from './routes/currenciesRoutes.js';

// --- অ্যাপ এবং সার্ভার সেটআপ ---
const app = express();
const server = http.createServer(app);

// --- চূড়ান্ত এবং সরলীকৃত CORS কনফিগারেশন ---
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
];

const corsOptions = {
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || (origin && origin.endsWith('.ngrok-free.app'))) {
            callback(null, true);
        } else {
            console.warn(`CORS Error: Origin '${origin}' not allowed.`);
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Auth-Token', 'x-requested-with'],
    credentials: true
};

// Socket.io সার্ভার সেটআপ
const io = new Server(server, { cors: corsOptions });

// পাথ ভ্যারিয়েবল
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- গ্লোবাল মিডলওয়্যার চেইন ---
// **এই একটিমাত্র CORS মিডলওয়্যারই যথেষ্ট**
app.use(cors(corsOptions));
// প্রিফ্লাইট রিকোয়েস্টের জন্য OPTIONS হ্যান্ডলার
app.options('*', cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => { req.io = io; next(); });

// --- স্ট্যাটিক ফাইল সার্ভিং (এখানে আর কাস্টম CORS মিডলওয়্যারের প্রয়োজন নেই) ---
const staticUploadsPath = path.resolve(__dirname, '../public/uploads');
app.use('/uploads', express.static(staticUploadsPath));
console.log(`>>> Serving static files from: ${staticUploadsPath}`);

// --- একটি বেস বা রুট পাথ (/) যোগ করা হচ্ছে ---
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Welcome to the CrossXact API!',
        status: 'OK',
        timestamp: new Date().toISOString()
    });
});

// --- API রুটগুলোকে যুক্ত করা ---
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/gateways', gatewayRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/testimonials', testimonialRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/currencies', currenciesRoutes);

// --- এরর হ্যান্ডলিং মিডলওয়্যার (সব রুটের শেষে) ---

// রুট পাওয়া না গেলে 404 হ্যান্ডেল করা
app.use((req, res, next) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// গ্লোবাল এরর হ্যান্ডলিং মিডলওয়্যার
app.use((err, req, res, next) => {
    console.error('An unhandled server error occurred:', err.stack || err);
    res.status(500).json({ message: err.message || 'Something went wrong on the server.' });
});

// --- মূল সার্ভার ফাংশন ---
const startServer = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error('FATAL ERROR: MONGO_URI is not defined in your .env file.');
        }
        await mongoose.connect(process.env.MONGO_URI);
        console.log('>>> MongoDB connected successfully!');

        io.on('connection', (socket) => {
            console.log('A user connected via Socket.io:', socket.id);
            socket.on('disconnect', () => {
                console.log('User disconnected:', socket.id);
            });
        });

        const PORT = process.env.PORT || 5000;
        server.listen(PORT, () => {
            console.log(`>>> Server with Socket.io is running on http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('>>> Failed to start the server:', error.message);
        process.exit(1);
    }
};

// সার্ভার চালু করা
startServer();