// backend/models/Testimonial.js

import mongoose from 'mongoose';

const TestimonialSchema = new mongoose.Schema({
    // --- **চূড়ান্ত সমাধান:** exchange_id এখন একটি ObjectId এবং Transaction মডেলকে রেফারেন্স করছে ---
    exchange_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Transaction', // <-- এটি 'Transaction' মডেলকে নির্দেশ করছে
        required: true,
        unique: true, // প্রতিটি ট্রানজেকশনের জন্য শুধুমাত্র একটি টেস্টিমোনিয়াল থাকবে
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    author_name: { // ব্যবহারকারীর নাম এখানেও রাখা যেতে পারে, populate-এর উপর নির্ভরতা কমাতে
        type: String,
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    comment: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
    },
    is_approved: {
        type: Boolean,
        default: false,
        index: true,
    },
    is_featured: { // হোমপেজে দেখানোর জন্য
        type: Boolean,
        default: false,
    },
    approved_by: { // কোন অ্যাডমিন approve করেছে
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    published_at: { // কখন approve করা হয়েছে
        type: Date,
    },
    admin_reply: {
        type: String,
        trim: true,
    },
    status: { // 'approved'/'pending'/'rejected' - is_approved-এর পরিবর্তে এটি ব্যবহার করা যেতে পারে
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
    },

}, { timestamps: true });


const Testimonial = mongoose.models.Testimonial || mongoose.model('Testimonial', TestimonialSchema);

export default Testimonial;