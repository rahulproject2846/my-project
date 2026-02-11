import React from 'react';
// পরিবর্তন: সঠিক ক্লায়েন্ট কম্পোনেন্ট ইম্পোর্ট করা হচ্ছে
import BlogClientPage from '@/components/blog/BlogClientPage'; 
import './page.css';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// সার্ভারে ডেটা ফেচ করার ফাংশন
async function getBlogPosts() {
    try {
        const res = await fetch(`${BACKEND_URL}/api/news/public/latest?limit=100`, { 
            next: { revalidate: 3600 } 
        });
        if (!res.ok) { return []; }
        return await res.json();
    } catch (error) {
        console.error("Error fetching blog posts:", error);
        return [];
    }
}

// এটি এখন একটি शुद्ध সার্ভার কম্পোনেন্ট
const BlogPage = async () => {
    const posts = await getBlogPosts();
    
    // পোস্ট থেকে সকল ইউনিক ক্যাটাগরি বের করা
    const uniqueCategories = [
        'All', 
        ...new Set(posts.map(p => p.category?.name).filter(Boolean))
    ];

    return (
        <main className="blog-page-main">
            {/* সঠিক ক্লায়েন্ট কম্পোনেন্ট রেন্ডার করা হচ্ছে, যা পোস্টের তালিকা দেখাতে পারে।
            */}
            <BlogClientPage initialPosts={posts} categories={uniqueCategories} />
        </main>
    );
};

export default BlogPage;
