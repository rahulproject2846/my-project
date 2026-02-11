// models/ExchangePair.js (v2.1 - The Intelligent Trading Route)

import mongoose from 'mongoose';

const ExchangePairSchema = new mongoose.Schema({
    from_gateway: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Gateway', 
        required: true 
    },
    to_gateway: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Gateway', 
        required: true 
    },
    
    // 'rate'-কে 'exchange_rate' করা হলো, যা আরও বেশি বর্ণনামূলক
    exchange_rate: { 
        type: Number, 
        required: true, 
        default: 1.0 
    },
    
    // নতুন: রেট-এর ধরণ
    rate_type: {
        type: String,
        enum: ['FIXED', 'MARKET_PERCENTAGE'], // ভবিষ্যতে আরও ধরণ যোগ করা যাবে
        default: 'FIXED'
    },
    
    // যদি rate_type 'MARKET_PERCENTAGE' হয়, তাহলে এটি ব্যবহৃত হবে
    market_rate_margin_percentage: {
        type: Number,
        default: 1 // উদাহরণ: লাইভ মার্কেট রেটের উপর ১% মার্জিন
    },
    
    commission_percentage: { type: Number, default: 0 },
    fixed_fee: { type: Number, default: 0 },

    // নতুন: ট্রানজেকশনের সীমা
    min_amount: { type: Number, default: 10 },
    max_amount: { type: Number, default: 10000 },
    
    is_active: { type: Boolean, default: true, index: true },
    // নতুন ফিল্ড যোগ করা হয়েছে
    auto_disable_on_low_reserve: { type: Boolean, default: false }, // যদি রিজার্ভ কম হয় তাহলে স্বয়ংক্রিয়ভাবে ডিজেবল হবে
    
    // নতুন: নিরীক্ষা এবং মেটাডেটা
    notes: { type: String, trim: true }, // অ্যাডমিনদের জন্য অভ্যন্তরীণ নোট

    last_updated_by: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User' 
    },
}, { timestamps: true });

// দুটি গেটওয়ের মধ্যে একটি অনন্য এক্সচেঞ্জ পেয়ার নিশ্চিত করার জন্য ইনডেক্স
ExchangePairSchema.index({ from_gateway: 1, to_gateway: 1 }, { unique: true });

const ExchangePair = mongoose.models.ExchangePair || mongoose.model('ExchangePair', ExchangePairSchema);

export default ExchangePair;
