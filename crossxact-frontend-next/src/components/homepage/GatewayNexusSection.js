'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Button, Typography } from 'antd';
import { ArrowRightOutlined, SwapOutlined } from '@ant-design/icons';
import Image from 'next/image';
import './GatewayNexusSection.css'; // আমরা এই নতুন CSS ফাইলটি তৈরি করব

const { Title, Paragraph } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const GatewayNexusSection = ({ gateways }) => {

    // অরবিটে দেখানোর জন্য কয়েকটি গেটওয়ে ফিল্টার করা হচ্ছে
    const orbitingGateways = useMemo(() => {
        if (!gateways) return [];
        // উদাহরণস্বরূপ, আমরা ৬টি গেটওয়ে দেখাব
        return gateways.filter(g => g.is_active && g.is_public).slice(0, 6);
    }, [gateways]);

    return (
        <div className="section-container">
            <div className="nexus-crystal-card">
                <div className="nexus-content-grid">

                    {/* বাম দিকের কন্টেন্ট */}
                    <div className="nexus-text-content">
                        <Paragraph className="nexus-small-title">Join the Ecosystem</Paragraph>
                        <Title level={2} className="nexus-main-title">
                            Start Your First Exchange
                        </Title>
                        <Paragraph className="nexus-description">
                            Experience fast, secure, and reliable transactions through our interconnected network of global gateways.
                        </Paragraph>
                        <Link href="/#exchange-calculator"> {/* হিরো সেকশনের ক্যালকুলেটরে লিঙ্ক করা যেতে পারে */}
                            <Button type="primary" size="large" className="nexus-cta-button">
                                Get Started <ArrowRightOutlined />
                            </Button>
                        </Link>
                    </div>

                    {/* ডান দিকের ভিজ্যুয়াল */}
                    <div className="nexus-visual-container">
                        <div className="nexus-core">
                            <SwapOutlined />
                        </div>

                        {/* অরবিট এবং গেটওয়ে */}
                        <div className="orbit orbit-1">
                            {orbitingGateways.slice(0, 3).map((gw, index) => (
                                <div key={gw._id} className={`orbiting-gateway gw-1-${index + 1}`}>
                                    <Image src={`${BACKEND_URL}${gw.image_url}`} alt={gw.name} width={40} height={40} />
                                </div>
                            ))}
                        </div>
                        <div className="orbit orbit-2">
                            {orbitingGateways.slice(3, 6).map((gw, index) => (
                                <div key={gw._id} className={`orbiting-gateway gw-2-${index + 1}`}>
                                    <Image src={`${BACKEND_URL}${gw.image_url}`} alt={gw.name} width={40} height={40} />
                                </div>
                            ))}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default GatewayNexusSection;