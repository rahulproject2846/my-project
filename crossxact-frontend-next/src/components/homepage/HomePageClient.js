"use client";

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { Spin } from 'antd';

// --- **চূড়ান্ত সমাধান:** হোমপেজের সমস্ত সেকশন কম্পোনেন্ট এখানে ইম্পোর্ট করা হচ্ছে ---
import HeroSection from '@/components/homepage/HeroSection';
import NotificationBar from '@/components/common/NotificationBar';
import HowItWorksSection from '@/components/homepage/HowItWorksSection';
import LatestExchangesSection from '@/components/homepage/LatestExchangesSection';
import OurReservesSection from '@/components/homepage/OurReservesSection';
import TrackExchangeSection from '@/components/homepage/TrackExchangeSection';
import TestimonialsSection from '@/components/homepage/TestimonialsSection';
import PaymentMethodsSection from '@/components/homepage/PaymentMethodsSection';
import GatewayNexusSection from '@/components/homepage/GatewayNexusSection';
import NewsSection from '@/components/homepage/NewsSection';


const HomePageClient = ({ gatewaysData }) => {
    const { loading: authLoading } = useAuth();

    // শুধুমাত্র সক্রিয় এবং পাবলিক গেটওয়েগুলো ফিল্টার করা
    const supportedGateways = (gatewaysData || []).filter(g => g.is_active && g.is_public);
    
    // AuthContext লোড না হওয়া পর্যন্ত একটি প্লেসহোল্ডার বা স্পিনার দেখানো
    if (authLoading) {
        return (
            <div style={{ display: 'grid', placeItems: 'center', minHeight: '80vh' }}>
                <Spin size="large" tip="Initializing Application..." />
            </div>
        );
    }
    
    // AuthContext লোড হওয়ার পরেই সম্পূর্ণ হোমপেজ রেন্ডার করা হবে
    return (
        <>
            <HeroSection gateways={gatewaysData} />
            <NotificationBar />
            
            <div className="section-container">
                <HowItWorksSection />
            </div>
            <div className="section-container">
                <LatestExchangesSection />
            </div>
            <div className="section-container">
                <OurReservesSection gateways={gatewaysData} />
            </div>
            <div className="section-container">
                <TrackExchangeSection />
            </div>
            <div className="section-container">
                <TestimonialsSection />
            </div>
            <div className="section-container">
                <NewsSection />
            </div>
             <div className="section-container">
                <PaymentMethodsSection gateways={supportedGateways} />
            </div>
            <div className="section-container">
                <GatewayNexusSection gateways={gatewaysData} />
            </div>
        </>
    );
};

export default HomePageClient;