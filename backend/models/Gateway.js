import mongoose from 'mongoose';

/**
 * @typedef {Object} Gateway
 * @description Represents a payment gateway or method available in the system (e.g., Bkash, Skrill, Bank Transfer, USDT).
 * This model is the single source of truth for all payment methods and gateways.
 *
 * @property {string} name - The display name of the gateway (e.g., "bKash Personal"). Required.
 * @property {string} symbol - A short, unique symbol for the gateway (e.g., "BKASH", "SKRILL"). Required, Unique, Uppercase.
 * @property {string} type - The category of the gateway.
 * @property {string} currency_symbol - The currency symbol for this gateway (e.g., "BDT", "USD"). Deprecated in favor of 'currency' ref.
 * @property {mongoose.Schema.Types.ObjectId} currency - The primary currency associated with this gateway.
 * @property {string} image_url - URL for the gateway's logo.
 * @property {number} reserve - The current available balance for this gateway.
 * @property {number} low_reserve_threshold - A threshold below which a low reserve alert is triggered.
 * @property {string} our_account_details - Instructions for the user on where to send money (e.g., "Our bKash Number: 01...").
 * @property {number} min_deposit - Minimum amount a user can send TO this gateway.
 * @property {number} max_deposit - Maximum amount a user can send TO this gateway.
 * @property {number} min_withdrawal - Minimum amount a user can receive FROM this gateway.
 * @property {number} max_withdrawal - Maximum amount a user can receive FROM this gateway.
 * @property {number} processing_fee_percentage - Percentage-based fee for transactions using this gateway.
 * @property {number} processing_fee_fixed - Fixed fee for transactions using this gateway.
 * @property {string} processing_time - Estimated time to process transactions (e.g., "5-10 minutes").
 * @property {boolean} is_active - Master switch to enable or disable the gateway and all its pairs.
 * @property {boolean} is_public - If true, this gateway is shown to all users on the public website.
 * @property {boolean} can_send - If true, users can send funds FROM this gateway.
 * @property {boolean} can_receive - If true, users can receive funds TO this gateway.
 * @property {number} priority - A number for sorting gateways in lists. Lower numbers have higher priority.
 */
const GatewaySchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    symbol: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    type: { 
        type: String, 
        enum: ['Mobile Banking', 'E-Wallet', 'Crypto', 'Bank', 'Fiat'], 
        default: 'E-Wallet',
        index: true
    },
    // vvv--- `currency_symbol` এর পরিবর্তে `currency` রেফারেন্স ব্যবহার করা হচ্ছে ---vvv
    currency: { type: mongoose.Schema.Types.ObjectId, ref: 'Currency', required: true },
    image_url: { type: String, trim: true },
    
    // Financial Details
    reserve: { type: Number, default: 0 },
    low_reserve_threshold: { type: Number, default: 1000 },
    our_account_details: { type: String, trim: true, default: '' }, // PaymentMethod থেকে our_account_details এসেছে
    
    // Transaction Limits (min_limit, max_limit এর পরিবর্তে)
    min_deposit: { type: Number, default: 10 },
    max_deposit: { type: Number, default: 100000 },
    min_withdrawal: { type: Number, default: 10 },
    max_withdrawal: { type: Number, default: 100000 },
    
    // Fees & Processing
    processing_fee_percentage: { type: Number, default: 0, min: 0, max: 100 },
    processing_fee_fixed: { type: Number, default: 0, min: 0 },
    processing_time: { type: String, default: '5-10 Minutes' },

    // Status & Visibility
    is_active: { type: Boolean, default: true, index: true },
    is_public: { type: Boolean, default: true },
    can_send: { type: Boolean, default: true },
    can_receive: { type: Boolean, default: true },
    
    // Sorting
    priority: { type: Number, default: 0, index: true },

}, { timestamps: true });

const Gateway = mongoose.models.Gateway || mongoose.model('Gateway', GatewaySchema);

export default Gateway;