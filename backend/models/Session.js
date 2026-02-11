// backend/models/Session.js (v2.0 - The Secure Session Sentinel)

import mongoose from 'mongoose';

const SessionSchema = new mongoose.Schema({
    user: { // <-- 'userId'-কে 'user' করা হলো, যা Mongoose-এর convention-এর সাথে সামঞ্জস্যপূর্ণ
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    token: {
        type: String,
        required: true,
        unique: true
    },
    
    // --- নতুন: জিও-লোকেশন এবং ডিভাইসের বিস্তারিত তথ্য ---
    ipAddress: {
        type: String,
        trim: true
    },
    userAgent: {
        type: String,
        trim: true
    },
    geolocation: { // <-- IP থেকে পাওয়া দেশের নাম, শহর ইত্যাদি
        country: String,
        city: String,
        region: String,
    },
    device_type: { // <-- User-Agent থেকে পার্স করে পাওয়া তথ্য
        type: String,
        enum: ['DESKTOP', 'MOBILE', 'TABLET', 'UNKNOWN'],
        default: 'UNKNOWN'
    },

    // --- সেশনের জীবনচক্র (Lifecycle) ---
    lastActiveAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    expiresAt: { // <-- টোকেনের মেয়াদোত্তীর্ণের তারিখ
        type: Date,
        required: true
    },
    
    // --- নতুন: নিরাপত্তা এবং স্ট্যাটাস ---
    is_active: { // এই সেশনটি কি বর্তমানে সক্রিয় আছে?
        type: Boolean,
        default: true
    },
    
    // যখন ব্যবহারকারী লগ-আউট করবে, তখন এই তারিখটি সেট করা হবে
    terminatedAt: {
        type: Date,
        default: null
    },

    // যদি কোনো সন্দেহজনক কার্যকলাপ সনাক্ত করা হয়
    is_flagged: {
        type: Boolean,
        default: false,
    }
}, {
    timestamps: true
});

// মেয়াদোত্তীর্ণ সেশনগুলো স্বয়ংক্রিয়ভাবে মুছে ফেলার জন্য TTL (Time-To-Live) ইনডেক্স
// এটি expiresAt তারিখের ৩০ দিন পর সেশনটি ডিলিট করে দেবে
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 2592000 });


const Session = mongoose.models.Session || mongoose.model('Session', SessionSchema);
export default Session;