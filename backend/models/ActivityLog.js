// models/ActivityLog.js (v2.0 - The Intelligent Audit & Behavior Engine)

import mongoose from 'mongoose';

const ActivityLogSchema = new mongoose.Schema({
    // --- "কে করেছে?" ---
    actor: {
        type: {
            id: { type: mongoose.Schema.Types.ObjectId, required: true },
            type: { type: String, required: true, enum: ['User', 'Admin', 'System'] }
        },
        required: true,
        index: true
    },
    
    // --- "কী করেছে?" ---
    action: {
        type: String,
        required: true,
        trim: true,
        // --- নতুন: আরও বিশদ এবং ক্যাটাগরি-ভিত্তিক অ্যাকশন ---
        // উদাহরণ: 'USER_LOGIN', 'GATEWAY_UPDATE', 'TRANSACTION_DELETE'
        // এটি ফিল্টার করাকে অনেক সহজ করে তুলবে
    },

    // --- "কীসের উপর করেছে?" (ঐচ্ছিক) ---
    target: {
        type: {
            id: { type: mongoose.Schema.Types.ObjectId, required: true },
            type: { type: String, required: true }, // e.g., 'Transaction', 'User', 'Gateway'
            displayName: { type: String } // e.g., 'Transaction CX-1234', 'User rahul_dutta'
        },
        index: true,
        default: null
    },

    // --- "কী পরিবর্তন হয়েছে?" (ঐচ্ছিক) ---
    // Update অ্যাকশনের জন্য, পুরোনো এবং নতুন ডেটার একটি স্ন্যাপশট রাখা যেতে পারে
    changes: {
        before: { type: mongoose.Schema.Types.Mixed },
        after: { type: mongoose.Schema.Types.Mixed }
    },
    
    // --- "কোথা থেকে করেছে?" ---
    context: {
        ipAddress: { type: String },
        userAgent: { type: String },
        source: { type: String, enum: ['WebApp', 'AdminPanel', 'API'], default: 'WebApp' } // অ্যাকশনটি কোথা থেকে এসেছে
    },

    // --- নতুন: নিরাপত্তা এবং স্ট্যাটাস ---
    status: {
        type: String,
        enum: ['SUCCESS', 'FAILURE'],
        default: 'SUCCESS',
        index: true
    },
    
    failure_reason: {
        type: String, // যদি স্ট্যাটাস 'FAILURE' হয়, তার কারণ
        default: null
    },
    
    severity: {
        type: String,
        enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], // গুরুত্বের স্তর
        default: 'LOW',
        index: true
    }
}, {
    timestamps: true
});


// ডেটাবেসের উপর চাপ কমাতে, একটি নির্দিষ্ট সময় পর লগগুলোকে আর্কাইভ করা যেতে পারে
// ActivityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 31536000 }); // e.g., 1 year

const ActivityLog = mongoose.model('ActivityLog', ActivityLogSchema);
export default ActivityLog;