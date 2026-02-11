// backend/models/Setting.js (v2.0 - The Master Control Program)
import mongoose from 'mongoose';

const SettingSchema = new mongoose.Schema({
    // key 필드는 অপরিবর্তিত
    key: { type: String, default: 'main_settings', unique: true },

    // --- GENERAL ---
    general: {
        site_name: { type: String, default: 'CrossXact' },
        contact_email: { type: String },
        copyright_text: { type: String, default: '© {{YEAR}} CrossXact. All rights reserved.' },
        // ... আপনার পুরোনো ফিল্ড ...
    },
    
    // --- APPEARANCE (নতুন 필্ডসহ) ---
    appearance: {
        theme_mode: { type: String, enum: ['light', 'dark'], default: 'dark' },
        primary_color: { type: String, default: '#38bdf8' },
        secondary_color: { type: String, default: '#ec4899' },
        border_radius: { type: Number, default: 12 },
        font_family: { type: String, default: "'Inter', sans-serif" },
        // --- নতুন: Layout & Density ---
        container_width: { type: Number, default: 1200 },
        density: { type: String, enum: ['compact', 'comfortable', 'spacious'], default: 'comfortable' },
    },
    
    // --- SECURITY (নতুন 필্ডসহ) ---
    security: {
        maintenance_mode: { type: Boolean, default: false },
        maintenance_message: { type: String },
        disable_registrations: { type: Boolean, default: false },
        ip_whitelist: { type: [String], default: [] },
        ip_blacklist: { type: [String], default: [] },
        // --- নতুন: Adaptive Throttling & 2FA ---
        login_attempt_threshold: { type: Number, default: 5 },
        lockout_duration_minutes: { type: Number, default: 15 },
        enforce_2fa_for_admins: { type: Boolean, default: false },
    },

    // --- NOTIFICATIONS (নতুন ফিল্ডসহ) ---
    notifications: {
        // --- নতুন: Event-Driven Matrix ---
        // প্রতিটি অবজেক্টের কী হবে ইভেন্টের নাম (e.g., 'user_registration')
        notification_matrix: { type: mongoose.Schema.Types.Mixed, default: {} },
        // e.g., { user_registration: { email: true, sms: false } }

        // SMTP এবং SMS অপরিবর্তিত
        smtp_host: String,
        // ...
    },

    // --- INTEGRATIONS (নতুন ফিল্ডসহ) ---
    integrations: {
        google_analytics_id: { type: String },
        live_chat_script: { type: String },
        // --- নতুন: Script Injection Location ---
        live_chat_script_location: { type: String, enum: ['head', 'footer'], default: 'footer' },
        
        // ... অন্যান্য ইন্টিগ্রেশন ...
    },

    // --- EXCHANGE (নতুন 필্ড) ---
    // এই সেকশনটি আমরা আগে বাদ দিয়েছিলাম, কিন্তু গ্লোবাল নিয়মের জন্য এটি অপরিহার্য
    exchange: {
        // --- নতুন: Tiered Commission ---
        commission_tiers: {
            type: [
                {
                    threshold: { type: Number, required: true },
                    rate: { type: Number, required: true }
                }
            ],
            default: [{ threshold: 0, rate: 2.0 }]
        },
        // --- নতুন: Automated Actions ---
        low_reserve_action: {
            type: String,
            enum: ['ALERT_ONLY', 'DISABLE_PAIR', 'APPLY_SURCHARGE'],
            default: 'ALERT_ONLY'
        }
    },
    
    // --- API ACCESS (অপরিবর্তিত) ---
    api_access: {
        enable_public_api: { type: Boolean, default: false },
        // ...
    }
}, { timestamps: true, minimize: false });

const Setting = mongoose.models.Setting || mongoose.model('Setting', SettingSchema);
export default Setting;