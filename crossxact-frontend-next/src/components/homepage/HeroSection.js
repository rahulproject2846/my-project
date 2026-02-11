'use client';
import React from 'react'; // useMemo, useEffect, useRef সরানো হলো
import { Typography } from 'antd';
import ExchangeCalculator from '@/components/homepage/ExchangeCalculator';
import './HeroSection.css'; // আমাদের নতুন CSS ফাইল

const { Title, Paragraph } = Typography;

const HeroSection = ({ gateways }) => { // gateways prop গ্রহণ করা হচ্ছে
    // যেহেতু মাউস ট্র্যাকিং এবং অ্যানিমেটেড টাইটেলের লজিক সরানো হয়েছে,
    // তাদের জন্য ব্যবহৃত useRef, useEffect, useMemo আর প্রয়োজন নেই।
    // যদি এই ফাংশনালিটিগুলো HeroSection-এ প্রয়োজন হয়, তবে সেগুলোকে পুনরায় যোগ করতে হবে।
    
    return (
        <section className="hero-section-crystal">
            <div className="hero-background-elements">
                <div className="aurora-layer"></div>
                <div className="grid-layer"></div>
            </div>
            
            <div className="hero-content-crystal">
                <div className="hero-text-content">
                    <Title level={1} className="hero-title-crystal">
                        Fast and Secure Currency Exchange
                    </Title>
                    <Paragraph className="hero-subtitle-crystal">
                        The clearest path to digital currency exchange. Fast, secure, and always in focus.
                    </Paragraph>
                </div>

                {/* এই র্যাপারটিই আমাদের ক্রিস্টাল কার্ড */}
                {/* ref={calculatorRef} এবং এর সাথে সম্পর্কিত মাউস ইভেন্ট হ্যান্ডলারগুলো সরানো হলো */}
                <div className="exchange-calculator-crystal-wrapper">
                    {/* ইন্টারেক্টিভ আলোর প্রতিফলনের জন্য এলিমেন্ট ref={glareRef} সরানো হলো */}
                    <div className="crystal-glare"></div>
                    <div className="crystal-content">
                        {/* gateways prop-টি সরাসরি ExchangeCalculator-কে পাস করা হচ্ছে */}
                        <ExchangeCalculator gateways={gateways}/>
                    </div>
                </div>
            </div>

            <div className="scroll-indicator">
                <div className="mouse-icon"></div>
            </div>
        </section>
    );
};

export default HeroSection;
