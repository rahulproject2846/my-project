import React from 'react';
import { notFound } from 'next/navigation';
import NewsDetailsClient from '@/components/blog/NewsDetailsClient';
import './page.css';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// শুধুমাত্র ID দিয়ে পোস্ট খোঁজার ফাংশন (ডিবাগিং সহ)
async function getPostData(id) {
    const url = `${BACKEND_URL}/api/news/public/id/${id}`;
    console.log(`[SERVER LOG] Attempting to fetch post from: ${url}`); // ১. কোন URL থেকে ডেটা আনা হচ্ছে?

    try {
        // ডিবাগিং এর জন্য সাময়িকভাবে ক্যাশ বন্ধ করা হলো
        const res = await fetch(url, { cache: 'no-store' });

        console.log(`[SERVER LOG] Response status for ID ${id}: ${res.status}`); // ২. API থেকে কী স্ট্যাটাস আসছে?

        if (!res.ok) {
            console.error(`[SERVER LOG] API call failed. Status: ${res.status}`);
            return null;
        }
        
        const data = await res.json();
        console.log(`[SERVER LOG] Successfully fetched data. Title: "${data.title}"`); // ৩. ডেটা সফলভাবে পাওয়া গেছে কিনা?
        return data;

    } catch (error) {
        console.error("[SERVER LOG] CRITICAL ERROR fetching post data:", error);
        return null;
    }
}

// সম্পর্কিত পোস্ট আনার ফাংশন (অপরিবর্তিত)
async function getRelatedPosts() {
    try {
        const res = await fetch(`${BACKEND_URL}/api/news/public/latest?limit=3`, { next: { revalidate: 3600 } });
        if (!res.ok) return [];
        return await res.json();
    } catch (error) {
        console.error("Error fetching related posts:", error);
        return [];
    }
}

// ডাইনামিক মেটাডেটা (SEO-এর জন্য)
export async function generateMetadata({ params }) {
    const post = await getPostData(params.slug);
    if (!post) { return { title: 'Post Not Found' }; }
    return { title: `${post.title} | CrossXact News`, description: post.summary };
}


const PostDetailsPage = async ({ params }) => {
    const postId = params.slug;
    console.log(`[SERVER LOG] Page component received ID: ${postId}`); // ৪. পেজটি সঠিক ID পাচ্ছে কিনা?
    
    const [post, relatedPosts] = await Promise.all([
        getPostData(postId),
        getRelatedPosts()
    ]);

    if (!post) {
        console.log(`[SERVER LOG] Post not found for ID "${postId}". Triggering 404 page.`); // ৫. পোস্ট না পেলে 404 দেখানো হচ্ছে কিনা?
        notFound();
    }

    return (
        <main className="blog-details-page-main">
            <NewsDetailsClient post={post} relatedPosts={relatedPosts} />
        </main>
    );
};

export default PostDetailsPage;
