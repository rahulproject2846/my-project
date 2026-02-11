// backend/models/Currency.js (v2.0 - The Global Monetary Standard)

import mongoose from 'mongoose';

const currencySchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Currency name is required.'],
        trim: true,
        unique: true
    },
    // symbol থেকে code-এ নাম পরিবর্তন করা হলো, যা ISO 4217 স্ট্যান্ডার্ডের সাথে সামঞ্জস্যপূর্ণ
    code: { // যেমন: USD, BDT, EUR
        type: String,
        required: [true, 'ISO 4217 currency code is required.'],
        trim: true,
        unique: true,
        uppercase: true,
        index: true
    },
    
    // --- নতুন: কারেন্সি সম্পর্কে আরও বিস্তারিত তথ্য ---
    symbol: { // যেমন: $, ৳, €
        type: String,
        required: [true, 'Currency symbol is required.'],
        trim: true
    },
    
    type: {
        type: String,
        required: true,
        enum: ['FIAT', 'CRYPTO', 'E_MONEY'],
        default: 'FIAT',
        index: true
    },

    // USD এর পরিবর্তে একটি বেস কারেন্সির (যেমন BDT) বিপরীতে রেট রাখা ভালো হতে পারে
    // তবে USD একটি গ্লোবাল স্ট্যান্ডার্ড, তাই এটিও ঠিক আছে
    exchange_rate_to_base: { 
        type: Number,
        required: true,
        default: 1
    },

    // --- নতুন: Formatting এবং Precision-এর জন্য ---
    decimal_digits: { // একটি কারেন্সির পরে কতগুলো ডেসিমেল থাকবে (যেমন BDT-র জন্য ২)
        type: Number,
        default: 2
    },
    
    country_code: { // কারেন্সিটি কোন দেশের (FIAT-এর জন্য)
        type: String,
        uppercase: true,
        trim: true,
        default: null
    },

    // --- নতুন: নিরাপত্তা এবং স্ট্যাটাস ---
    is_active: {
        type: Boolean,
        default: true,
        index: true
    },

    is_base_currency: { // আপনার সিস্টেমের মূল ভিত্তি কারেন্সি কোনটি?
        type: Boolean,
        default: false,
    },

}, { timestamps: true });

// নিশ্চিত করা হচ্ছে যে শুধুমাত্র একটিই বেস কারেন্সি থাকতে পারে
currencySchema.index({ is_base_currency: 1 }, { unique: true, partialFilterExpression: { is_base_currency: true } });


const Currency = mongoose.models.Currency || mongoose.model('Currency', currencySchema);
export default Currency;