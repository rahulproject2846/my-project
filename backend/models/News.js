// backend/models/News.js (চূড়ান্ত সংস্করণ)
import mongoose from 'mongoose';
import slugify from 'slugify';
import { nanoid } from 'nanoid';

const NewsSchema = new mongoose.Schema({
    title: { type: String, required: true },
    slug: { type: String, unique: true, sparse: true },
    summary: { type: String, required: true },
    content: { type: String, default: '' },
    image_url: { type: String },
    
    // --- `author_name` বাদ দিয়ে `author` ব্যবহার করা হচ্ছে ---
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    
    category: { type: String, default: 'General' },
    is_active: { type: Boolean, default: true },
    is_featured: { type: Boolean, default: false },
    publish_at: { type: Date, default: Date.now },
    view_count: { type: Number, default: 0 },
    versions: [mongoose.Schema.Types.Mixed] // Version History-এর জন্য
}, { timestamps: true });

NewsSchema.pre('save', function(next) {
    if ((this.isModified('title') || !this.slug) && this.title) {
        let baseSlug = slugify(this.title, { lower: true, strict: true });
        this.slug = `${baseSlug}-${nanoid(6)}`;
    }
    next();
});

const News = mongoose.models.News || mongoose.model('News', NewsSchema);
export default News;