// backend/models/AuditLog.js (v2.0 - The Immutable Ledger)

import mongoose from 'mongoose';

const AuditLogSchema = new mongoose.Schema({
    // --- "কে করেছে?" ---
    // adminId এবং adminUsername-কে একটি 'actor' অবজেক্টে একত্রিত করা হলো
    actor: {
        id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User', // <-- User মডেলের সাথে সরাসরি রেফারেন্স
            required: true,
            index: true
        },
        username: { // <-- ডেনরমালাইজেশন: username এখানেও রাখা হচ্ছে, যাতে বারবার populate করতে না হয়
            type: String,
            required: true
        }
    },
    
    // --- "কী করেছে?" ---
    // actionType-কে আরও সাধারণ 'action' করা হলো
    action: {
        type: String,
        required: true,
        trim: true,
        // enum রাখার প্রয়োজন নেই, এতে ভবিষ্যতে নতুন অ্যাকশন যোগ করা সহজ হবে
        // উদাহরণ: 'USER.UPDATE.STATUS', 'GATEWAY.CREATE'
    },

    // --- "কীসের উপর করেছে?" (আরও শক্তিশালী) ---
    target: {
        id: {
            type: String, // ObjectId বা কাস্টম ID উভয়ই হতে পারে
            required: true,
            index: true
        },
        type: { // যেমন: 'User', 'Gateway', 'Transaction'
            type: String, 
            required: true,
            index: true
        },
        displayName: { type: String } // যেমন: 'rahul_dutta' বা 'BKASH'
    },
    
    // --- নতুন: "কী পরিবর্তন হয়েছে?" ---
    // এটি "Log Context" ইন্সপেক্টরের জন্য অপরিহার্য
    changes: [{
        field: { type: String, required: true },
        oldValue: { type: mongoose.Schema.Types.Mixed },
        newValue: { type: mongoose.Schema.Types.Mixed },
    }],

    // --- বিবরণ এবং কনটেক্সট ---
    details: {
        type: String, // এটি একটি Human-readable সারাংশ, যেমন "Updated user 'rahul' status from active to suspended"
        required: true
    },
    
    context: {
        ipAddress: { type: String, trim: true },
        source: {
            type: String,
            enum: ['AdminPanel', 'API'], // অ্যাকশনটি অ্যাডমিন প্যানেল থেকে এসেছে নাকি সরাসরি API কল থেকে
            default: 'AdminPanel'
        }
    },
    
    // --- নতুন: নিরাপত্তা ---
    status: {
        type: String,
        enum: ['SUCCESS', 'FAILURE'], // কাজটি সফল হয়েছে নাকি ব্যর্থ হয়েছে
        default: 'SUCCESS'
    },
    
    failure_reason: {
        type: String // যদি ব্যর্থ হয়, তার কারণ
    },
}, {
    timestamps: true
});

const AuditLog = mongoose.model('AuditLog', AuditLogSchema);
export default AuditLog;