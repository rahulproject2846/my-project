// backend/models/User.js (v2.0 - The Secure Identity Vault - FINAL COMPLETE CODE)

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema({
    // --- Core Credentials ---
    username: { 
        type: String, 
        required: [true, 'Username is required.'], 
        unique: true, 
        trim: true, 
        index: true 
    },
    email: { 
        type: String, 
        required: [true, 'Email is required.'], 
        unique: true, 
        trim: true, 
        lowercase: true, 
        index: true 
    },
    password: { 
        type: String, 
        required: [true, 'Password is required.'], 
        select: false // API থেকে ডেটা পাঠানোর সময় পাসওয়ার্ড বাদ যাবে
    },

    // --- Profile Information (Nested Object) ---
    profile: {
        type: {
            full_name: { type: String, trim: true, default: '' },
            avatar_url: { type: String, trim: true, default: '' },
            date_of_birth: { type: Date, default: null },
            phone: {
                country_code: { type: String, trim: true, default: '+880' },
                number: { type: String, trim: true, default: '' }
            },
            address: {
                street: { type: String, trim: true, default: '' },
                city: { type: String, trim: true, default: '' },
                state: { type: String, trim: true, default: '' },
                zip_code: { type: String, trim: true, default: '' },
                country: { type: String, trim: true, default: '' }
            }
        },
        default: () => ({ phone: {}, address: {} }) // ডিফল্ট হিসেবে খালি অবজেক্ট
    },

    // --- System, Security & KYC ---
    roles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Role' }],
    
    kyc_status: {
        type: String,
        enum: ['NOT_SUBMITTED', 'PENDING_REVIEW', 'VERIFIED', 'REJECTED'],
        default: 'NOT_SUBMITTED',
        index: true
    },
    
    kyc_documents: {
        national_id_front: { type: String },
        national_id_back: { type: String },
        selfie_with_id: { type: String },
    },
    
    account_status: {
        type: String,
        enum: ['active', 'suspended', 'pending', 'banned'],
        default: 'active',
        index: true
    },

    is_verified: {
        type: {
            email: { type: Boolean, default: false },
            phone: { type: Boolean, default: false },
            address: { type: Boolean, default: false }, // Address verification
        },
        default: () => ({ email: false, phone: false, address: false })
    },
    
    two_factor_auth: {
        enabled: { type: Boolean, default: false },
        secret: { type: String, select: false },
        backup_codes: { type: [String], select: false },
    },

    transaction_summary: {
        total_transactions: { type: Number, default: 0 },
        total_volume_sent_base: { type: Number, default: 0 },
        total_volume_received_base: { type: Number, default: 0 },
        success_rate: { type: Number, default: 100 },
    },

    admin_notes: { type: String, trim: true, default: '' },
    
    // --- Session & Security Tokens ---
    lastLoginAt: { type: Date },
    lastLoginIp: { type: String, trim: true },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },

}, {
    timestamps: true 
});

// পাসওয়ার্ড হ্যাশ করার জন্য pre-save হুক
UserSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        return next();
    } catch (err) {
        return next(err);
    }
});

// পাসওয়ার্ড যাচাই করার মেথড
UserSchema.methods.comparePassword = async function(candidatePassword) {
    // this.password পাওয়া যাচ্ছে না কারণ select: false, তাই কোয়েরিতে বিশেষভাবে আনতে হবে
    if (!this.password || !candidatePassword) return false;
    return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.models.User || mongoose.model('User', UserSchema);
export default User;