// backend/models/Notification.js (চূড়ান্ত সংস্করণ)
import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
    message_en: { type: String, required: true },
    message_bn: { type: String, required: true },
    link: { type: String, default: '' }, // CTA Link-এর জন্য
    
    // --- নতুন ফিল্ড ---
    start_time: { type: Date, default: null },
    end_time: { type: Date, default: null },
    target_audience: [{ type: String, enum: ['All Users', 'Logged-in Users', 'Non-logged-in', 'Admins'] }],
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },

    is_active: { type: Boolean, default: true },
    display_order: { type: Number, default: 0 },
}, { timestamps: true });

const Notification = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
export default Notification;