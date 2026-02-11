import React from 'react';
import ContactClientPage from '@/components/contact/ContactClientPage';
import './page.css';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// সার্ভারে গেটওয়ে ডেটা ফেচ করার ফাংশন
async function getGatewayData() {
    try {
        const res = await fetch(`${BACKEND_URL}/api/gateways/public/gateways`, {
            next: { revalidate: 3600 } // প্রতি ঘন্টায় ডেটা রিফ্রেশ হবে
        });
        if (!res.ok) {
            console.error('Failed to fetch gateways, status:', res.status);
            return [];
        }
        return await res.json();
    } catch (error) {
        console.error("Error fetching gateway data for contact page:", error);
        return [];
    }
}

// এটি একটি সার্ভার কম্পোনেন্ট
const ContactPage = async () => {
    // সার্ভারে ডেটা নিয়ে আসা হচ্ছে
    const gateways = await getGatewayData();

    return (
        <main className="contact-page-main">
            {/* এখানে সমস্ত UI রেন্ডার করার দায়িত্ব ContactClientPage-কে দেওয়া হচ্ছে।
              এবং সার্ভার থেকে আনা 'gateways' ডেটা তাকে prop হিসেবে পাস করা হচ্ছে।
            */}
            <ContactClientPage gateways={gateways} />
        </main>
    );
};

export default ContactPage;