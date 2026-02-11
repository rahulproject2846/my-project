"use client";

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Typography, Empty } from 'antd'; // Modal, Card, Tooltip সরানো হয়েছে
import Image from 'next/image'; // Image কম্পোনেন্ট রাখা হয়েছে
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion'; // অ্যানিমেশনের জন্য রাখা হয়েছে
import './PaymentMethodsSection.css'; // আমাদের নতুন CSS ফাইল

const { Title, Paragraph, Text } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// ডিটেইলস প্যানেল কম্পোনেন্ট
const GatewayDetailsPanel = ({ gateway }) => {
    if (!gateway) {
        return (
            <div className="details-panel placeholder">
                <Text type="secondary">Hover over a gateway for details</Text>
            </div>
        );
    }

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={gateway._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: 'easeInOut' }}
                className="details-panel-content"
            >
                <div className="panel-header">
                    <img
                        src={`${BACKEND_URL}${gateway.image_url}`}
                        alt={gateway.name}
                        className="panel-logo"
                        onError={(e) => { e.currentTarget.src = '/placeholder.svg'; }} // Fallback for broken images
                    />
                    <div>
                        <Title level={4} className="panel-title">{gateway.name}</Title>
                        <Text className="panel-type">{gateway.type}</Text>
                    </div>
                </div>
                <div className="panel-stats">
                    <div className="stat-item">
                        <Text className="stat-label">Available Reserve</Text>
                        <Title level={3} className="stat-value">{gateway.reserve ? gateway.reserve.toLocaleString('en-US') : 'N/A'} <span className="stat-currency">{gateway.currency?.symbol || ''}</span></Title>
                    </div>
                    <div className="stat-item">
                        <Text className="stat-label">Processing Time</Text>
                        <Title level={3} className="stat-value">{gateway.processing_time || 'N/A'}</Title>
                    </div>
                </div>
                <div className="panel-fees">
                    <Text className="fee-label">Fees:</Text>
                    <Text className="fee-value">
                        {gateway.processing_fee_percentage !== undefined ? `${gateway.processing_fee_percentage}%` : 'N/A'}
                        {gateway.processing_fee_fixed !== undefined ? ` + ${gateway.processing_fee_fixed} ${gateway.currency?.symbol || ''}` : ''}
                    </Text>
                </div>
                {gateway.description && (
                    <div className="panel-description">
                        <Paragraph>{gateway.description}</Paragraph>
                    </div>
                )}
            </motion.div>
        </AnimatePresence>
    );
};


const PaymentMethodsSection = ({ gateways = [] }) => { // Default to empty array
    const { t } = useTranslation();
    const sectionRef = useRef(null);
    const [isVisible, setIsVisible] = useState(false);
    const [filter, setFilter] = useState('All');
    // হোভার করা বা ডিফল্ট গেটওয়েকে ডিটেইলস প্যানেলে দেখানোর জন্য
    const [activeGateway, setActiveGateway] = useState(null);

    // --- Parallax অ্যানিমেশন (অপরিবর্তিত) ---
    useEffect(() => {
        const parallaxShapes = sectionRef.current?.querySelectorAll('.crystal-shape');
        if (!parallaxShapes) return;

        const handleScroll = () => {
            const scrollY = window.scrollY;
            const sectionTop = sectionRef.current.offsetTop;
            const scrollPercent = (scrollY - sectionTop) / window.innerHeight;

            if (scrollPercent > -1 && scrollPercent < 1) {
                parallaxShapes.forEach(shape => {
                    const speed = parseFloat(shape.dataset.speed);
                    const yPos = -(scrollPercent * speed * 100);
                    shape.style.transform = `translateY(${yPos}px)`;
                });
            }
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { setIsVisible(true); observer.unobserve(entry.target); }
        }, { threshold: 0.1 });

        const currentRef = sectionRef.current;
        if (currentRef) observer.observe(currentRef);
        return () => { if (currentRef) observer.unobserve(currentRef); };
    }, []);

    // --- ডেটা ফিল্টারিং ---
    const displayMethods = useMemo(() => {
        if (!gateways) return []; // Ensure gateways is not null/undefined
        return gateways
            .filter(g => g.is_active && g.is_public && g.image_url) // Filter for active, public, and existing image_url
            .filter(g => filter === 'All' || g.type === filter)
            .sort((a, b) => (a.priority || 99) - (b.priority || 99));
    }, [gateways, filter]);
    
    // প্রথমবার লোড হওয়ার সময় বা ফিল্টার পরিবর্তনের সময় ডিফল্ট একটিভ গেটওয়ে সেট করা
    useEffect(() => {
        if (displayMethods.length > 0) {
            // যদি current activeGateway ফিল্টার করা ডেটার মধ্যে না থাকে, অথবা প্রথমবার লোড হচ্ছে
            if (!activeGateway || !displayMethods.some(g => g._id === activeGateway._id)) {
                setActiveGateway(displayMethods.find(g => g.is_recommended) || displayMethods[0]);
            }
        } else {
            setActiveGateway(null);
        }
    }, [displayMethods, activeGateway]); // activeGateway কেও dependency হিসেবে যোগ করা হয়েছে

    const filterOptions = useMemo(() => ['All', ...new Set(gateways.map(g => g.type))], [gateways]);

    return (
        <>
            <section
                className={`payment-methods-section ${isVisible ? 'is-visible' : ''}`}
                ref={sectionRef}
            >
                {/* নতুন ক্রিস্টাল Parallax শেপ */}
                <div className="crystal-shape shape-1" data-speed="0.5"></div>
                <div className="crystal-shape shape-2" data-speed="0.8"></div>
                
                <div className="section-container">
                    <header className="section-header">
                        <h2 className="section-title">
                            Our Secure <span className="highlight">Gateway Matrix</span>
                        </h2>
                        <p className="section-description">
                            Explore our wide range of trusted payment methods. Hover over any gateway to see its live operational status and details.
                        </p>
                    </header>

                    <div className="gateway-filter-controls animated-component" style={{ '--delay-index': 3 }}>
                        {filterOptions.map(option => (
                            <button key={option} className={`filter-btn ${filter === option ? 'active' : ''}`} onClick={() => setFilter(option)}>
                                {t(option.toLowerCase())}
                            </button>
                        ))}
                    </div>

                    <div className="gateway-matrix-layout">
                        {/* বাম কলাম: গেটওয়ে গ্রিড */}
                        <motion.div 
                            className="gateways-grid"
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ staggerChildren: 0.05 }}
                        >
                            {displayMethods.length > 0 ? displayMethods.map((gateway, index) => (
                                <motion.div 
                                    key={gateway._id}
                                    className={`gateway-card ${activeGateway?._id === gateway._id ? 'focused' : ''}`}
                                    onMouseEnter={() => setActiveGateway(gateway)} // হোভার করলে activeGateway সেট হবে
                                    variants={{ hidden: { opacity: 0, scale: 0.9 }, visible: { opacity: 1, scale: 1 } }}
                                    transition={{ duration: 0.3 }} // Added transition for card appearance
                                >
                                    <img 
                                        src={`${BACKEND_URL}${gateway.image_url}`} 
                                        alt={gateway.name} 
                                        className="gateway-logo-image"
                                        onError={(e) => { e.currentTarget.src = '/placeholder.svg'; }} // Fallback for broken images
                                    />
                                    {gateway.is_recommended && <div className="recommended-badge">★</div>}
                                    <h4 className="gateway-name">{gateway.name}</h4> {/* Added gateway name to card */}
                                </motion.div>
                            )) : (
                                <div className="empty-grid-state">
                                    <Empty description={t('noGatewaysForFilter', 'No gateways match this filter.')} />
                                </div>
                            )}
                        </motion.div>

                        {/* ডান কলাম: লাইভ ডিটেইলস প্যানেল */}
                        <div className="live-details-panel">
                            <GatewayDetailsPanel gateway={activeGateway} />
                        </div>
                    </div>
                </div>
            </section>
            
            {/* Modal removed as details are now shown in GatewayDetailsPanel */}
        </>
    );
};

export default PaymentMethodsSection;
