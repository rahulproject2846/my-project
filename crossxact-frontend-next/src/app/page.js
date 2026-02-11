import React from 'react';
import HomePageClient from '@/components/homepage/HomePageClient'; // আমাদের নতুন ক্লায়েন্ট কম্পোনেন্ট

// প্রয়োজনীয় CSS ফাইলগুলো এখানে ইম্পোর্ট করা যেতে পারে
// ...

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// সার্ভারে ডেটা ফেচ করার ফাংশন
async function getGatewaysData() {
    try {
        const res = await fetch(`${BACKEND_URL}/api/gateways/public/gateways`, { next: { revalidate: 60 } });
        if (!res.ok) { return []; }
        return await res.json();
    } catch (error) {
        console.error('Error fetching gateways in Home Page:', error);
        return [];
    }
}

// এটি এখন একটি शुद्ध সার্ভার কম্পোনেন্ট
const Home = async () => {
    const gatewaysData = await getGatewaysData();
    
    return (
        <main>
            {/* 
              এখানে আর কোনো UI রেন্ডার হচ্ছে না।
              সমস্ত UI এখন HomePageClient দ্বারা নিয়ন্ত্রিত হচ্ছে।
            */}
            <HomePageClient gatewaysData={gatewaysData} />
        </main>
    );
};

export default Home;