// backend/models/Testimonial.js
import mongoose from 'mongoose';

const TestimonialSchema = new mongoose.Schema({
    // exchange_id এখন একটি ObjectId এবং এটি 'Transaction' মডেলকে নির্দেশ করছে, যা ডেটাবেস সম্পর্কের জন্য সঠিক পদ্ধতি।
    exchange_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Transaction', // 'Transaction' মডেলের সাথে সম্পর্ক স্থাপন
        required: false,
        unique: false, // নিশ্চিত করে যে প্রতিটি ট্রানজেকশনের জন্য কেবল একটি টেস্টিমোনিয়াল থাকবে
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // 'User' মডেলের সাথে সম্পর্ক স্থাপন
        required: true,
    },
    // author_name সরাসরি সংরক্ষণ করা একটি ভালো অভ্যাস। এতে প্রতিবার user populate করার প্রয়োজন হয় না।
    author_name: { 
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
    // is_approved বুলিয়ানের চেয়ে 'status' ব্যবহার করা অনেক বেশি তথ্যবহুল এবং 확장যোগ্য (scalable)।
    status: { 
        type: String,
        enum: ['pending', 'approved', 'rejected'], // সম্ভাব্য মান নির্ধারণ
        default: 'pending',
        index: true, // এই ফিল্ডের উপর কোয়েরি দ্রুত করার জন্য ইনডেক্সিং
    },
    // --- এই দুটি নতুন ফিল্ড যুক্ত করুন ---
    internal_notes: {
        type: String,
        trim: true,
    },
    is_flagged: {
        type: Boolean,
        default: false,
    },
    is_featured: { // হোমপেজে প্রদর্শনের জন্য বিশেষ ফ্ল্যাগ
        type: Boolean,
        default: false,
    },
    approved_by: { // কোন অ্যাডমিন কাজটি করেছেন তার রেকর্ড রাখার জন্য
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    published_at: { // কখন approve করা হয়েছে তার সময়কাল
        type: Date,
    },
    admin_reply: { // অ্যাডমিনের পক্ষ থেকে কোনো উত্তর থাকলে
        type: String,
        trim: true,
    },
}, { 
    timestamps: true // createdAt এবং updatedAt ফিল্ড স্বয়ংক্রিয়ভাবে যুক্ত হবে
});

const Testimonial = mongoose.models.Testimonial || mongoose.model('Testimonial', TestimonialSchema);

export default Testimonial;