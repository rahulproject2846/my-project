// models/Role.js (v2.0 - The Hierarchical Access Layer)

import mongoose from 'mongoose';

const RoleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Role name is required.'],
        unique: true,
        trim: true,
        // lowercase বাদ দেওয়া হলো, 'Support Manager'-এর মতো নাম রাখার জন্য
    },
    description: {
        type: String,
        required: [true, 'Description is required.'],
        trim: true
    },
    permissions: {
        type: [String],
        default: []
    },
    
    // --- নতুন: হায়ারার্কি এবং উত্তরাধিকার (Hierarchy & Inheritance) ---
    // একটি রোল কোন রোল থেকে পারমিশন উত্তরাধিকার সূত্রে পাবে, তা নির্ধারণ করার জন্য
    parent: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Role',
        default: null,
    },
    
    // একটি রোলের লেভেল বা স্তর, যা দিয়ে হায়ারার্কি তৈরি করা সহজ হবে
    level: {
        type: Number,
        default: 1, // 'User'-এর মতো বেস রোলের জন্য 0 বা 1 হতে পারে
    },

    is_system_role: {
        type: Boolean,
        default: false,
        immutable: true // একবার true সেট করা হলে, এটি আর পরিবর্তন করা যাবে না
    },
    
    // --- নতুন: স্ট্যাটাস ---
    is_active: {
        type: Boolean,
        default: true,
        index: true
    },

}, { timestamps: true });


// একটি রোল যেন নিজেকেই parent হিসেবে সেট করতে না পারে, তার জন্য একটি ভ্যালিডেশন
RoleSchema.pre('save', function(next) {
    if (this.parent && this.parent.toString() === this._id.toString()) {
        next(new Error("A role cannot be its own parent."));
    } else {
        next();
    }
});


const Role = mongoose.models.Role || mongoose.model('Role', RoleSchema);
export default Role;