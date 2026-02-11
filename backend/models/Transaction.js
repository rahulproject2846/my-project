// backend/models/Transaction.js (v2.0 - The Immutable Ledger Entry)

import mongoose from 'mongoose';

const TransactionSchema = new mongoose.Schema({
    // --- অপরিবর্তিত কোর ফিল্ড ---
    exchange_id: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Guest-এর জন্য required: false
    
    from_gateway: { type: mongoose.Schema.Types.ObjectId, ref: 'Gateway', required: true },
    to_gateway: { type: mongoose.Schema.Types.ObjectId, ref: 'Gateway', required: true },
    
    amount_sent: { type: Number, required: true },
    amount_received: { type: Number, required: true },
    
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'cancelled', 'refunded', 'on_hold'],
        default: 'pending',
        index: true
    },
    
    // --- User Provided Details (অপরিবর্তিত) ---
    user_provided_account_number: { type: String, required: true, trim: true },
    user_provided_contact_number: { type: String, trim: true }, // Not always required
    user_provided_transaction_id: { type: String, trim: true },

    
    // --- **নতুন:** Financial & Audit Details ---
    fees: {
        commission: { type: Number, required: true, default: 0 }, // Percent-based fee amount
        fixed_fee: { type: Number, required: true, default: 0 },   // Fixed fee amount
    },

    profit: { // আনুমানিক লাভ (বেস কারেন্সিতে)
        type: Number,
        default: 0
    },

    exchange_rate_at_transaction: { type: Number, required: true },
    
    // --- **নতুন:** Status History & Context ---
    // প্রতিটি স্ট্যাটাস পরিবর্তনের লগ
    status_history: [{
        status: { type: String },
        changed_at: { type: Date, default: Date.now },
        changed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // কোন অ্যাডমিন পরিবর্তন করেছে
    }],

    completed_at: { type: Date }, // কখন সম্পন্ন হয়েছে
    
    completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    
    // Admin Notes (অপরিবর্তিত)
    admin_notes: { type: String, trim: true },

    // --- নতুন: নিরাপত্তা ---
    is_flagged: { type: Boolean, default: false },
    flagged_reason: { type: String }, // ফ্ল্যাগ করার কারণ
    
    context: {
        ip_address: { type: String },
        user_agent: { type: String }
    }

}, {
    timestamps: true 
});

// যখনই একটি নতুন ট্রানজেকশন তৈরি হবে, তার প্রথম স্ট্যাটাস 'pending' হিসেবে status_history-তে সেভ হবে
TransactionSchema.pre('save', function(next) {
    if (this.isNew) {
        this.status_history.push({ 
            status: this.status, 
            changed_at: new Date(),
            // যদি অ্যাডমিন তৈরি করে, তাহলে changed_by যোগ হবে, কিন্তু user-এর ক্ষেত্রে এটি null থাকবে
            changed_by: this.user 
        });
    }
    next();
});

const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', TransactionSchema);

export default Transaction;