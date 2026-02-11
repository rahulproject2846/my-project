"use client";

import React, { useRef, useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { Spin, Typography, Tooltip, Input, Button } from 'antd';
import { FacebookOutlined, TwitterOutlined, LinkedinOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useSettings } from '@/context/SettingsContext';
import { useTranslation } from 'react-i18next';
import './Footer.css'; // The final merged CSS file should be used

const { Text, Title, Paragraph } = Typography;

const Footer = () => {
    // Hooks
    const { settings, loadingSettings } = useSettings();
    const { t } = useTranslation();
    const footerRef = useRef(null);
    const [isVisible, setIsVisible] = useState(false);
    
    // ইন্টারেক্টিভ Aurora ইফেক্টের জন্য
    useEffect(() => {
        const handleMouseMove = (event) => {
            if (!footerRef.current) return;
            const { clientX, clientY } = event;
            const footerBounds = footerRef.current.getBoundingClientRect();
            const x = clientX - footerBounds.left;
            const y = clientY - footerBounds.top;
            footerRef.current.style.setProperty('--mouse-x', `${x}px`);
            footerRef.current.style.setProperty('--mouse-y', `${y}px`);
        };
        const currentRef = footerRef.current;
        if (currentRef) {
            currentRef.addEventListener('mousemove', handleMouseMove);
        }
        return () => {
            if (currentRef) {
                currentRef.removeEventListener('mousemove', handleMouseMove);
            }
        };
    }, []);

    // Staggered animation এর জন্য
    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) { setIsVisible(true); observer.unobserve(entry.target); }
        }, { threshold: 0.1 });

        const currentRef = footerRef.current;
        if (currentRef) observer.observe(currentRef);
        return () => { if (currentRef) observer.unobserve(currentRef) };
    }, []);
    
    const gateways = settings?.gateways || [];
    const activeGateways = useMemo(() => gateways.filter(g => g.is_active && g.can_send), [gateways]);

    const copyrightText = settings?.general?.copyright_text || t('copyrightText', `© ${new Date().getFullYear()} CrossXact. All rights reserved.`);
    const siteName = settings?.general?.site_name || "CrossXact";
    const siteDescription = settings?.general?.site_description || "The most powerful and secure digital currency exchange system.";

    // Real-time Gateway Ticker এর জন্য
    const tickerContent = useMemo(() => {
        if (activeGateways.length === 0) return null;
        return [...activeGateways, ...activeGateways].map((gateway, index) => (
            <div className="ticker-item" key={`${gateway._id}-${index}`}>
                {gateway.name} <span>● Active</span>
            </div>
        ));
    }, [activeGateways]);
    
    return (
        <footer 
            className={`main-footer-crystal ${isVisible ? 'is-visible' : ''}`}
            ref={footerRef}
        >
            {/* ইন্টিগ্রেটেড গেটওয়ে টিকার */}
            {tickerContent && (
                <div className="crystal-ticker-wrapper">
                    <div className="crystal-ticker-content">{tickerContent}</div>
                </div>
            )}

            <div className="section-container">
                <div className="footer-crystal-container">
                    <div className="footer-grid">
                        
                        {/* কলাম ১: ব্র্যান্ড */}
                        <div className="footer-column brand-column" style={{'--delay-index': 1}}>
                            <Link href="/" className="footer-logo"><span>{siteName}</span></Link>
                            <Paragraph type="secondary" className="brand-description">
                                {loadingSettings ? <Spin size="small" /> : siteDescription}
                            </Paragraph>
                        </div>
                        
                        {/* কলাম ২: কোম্পানি */}
                        <div className="footer-column" style={{'--delay-index': 2}}>
                            <h5 className="footer-column-title">{t('company', 'Company')}</h5>
                            <div className="kinetic-footer-links">
                                <Link href="/about"><span>{t('aboutUs', 'About Us')}</span></Link>
                                <Link href="/blog"><span>{t('blog', 'Our Blog')}</span></Link>
                                <Link href="/contact"><span>{t('contact', 'Contact Us')}</span></Link>
                            </div>
                        </div>

                        {/* কলাম ৩: সোশ্যাল */}
                        <div className="footer-column" style={{'--delay-index': 3}}>
                            <h5 className="footer-column-title">{t('socials', 'Socials')}</h5>
                            <div className="kinetic-social-links">
                                <Tooltip title="Facebook"><a href="https://facebook.com" target="_blank" rel="noopener noreferrer"><FacebookOutlined /> Facebook</a></Tooltip>
                                <Tooltip title="Twitter"><a href="https://twitter.com" target="_blank" rel="noopener noreferrer"><TwitterOutlined /> Twitter</a></Tooltip>
                                <Tooltip title="LinkedIn"><a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"><LinkedinOutlined /> Linkedin</a></Tooltip>
                            </div>
                        </div>

                        {/* কলাম ৪: নিউজলেটার */}
                        <div className="footer-column" style={{'--delay-index': 4}}>
                            <h5 className="footer-column-title">{t('newsletter', 'Newsletter')}</h5>
                            <Paragraph type="secondary" className="newsletter-description">
                                Receive product updates, news, and exclusive early access.
                            </Paragraph>
                            <div className="newsletter-form">
                                <Input placeholder="Enter your email..." className="newsletter-input" />
                                <Button shape="circle" icon={<ArrowRightOutlined />} className="newsletter-button" />
                            </div>
                        </div>
                    </div>

                    {/* ফুটারের নিচের বার */}
                    <div className="footer-bottom-bar">
                        <Text type="secondary" className="copyright-text">
                            {loadingSettings ? <Spin size="small" /> : copyrightText}
                        </Text>
                        <div className="footer-legal-links">
                            <Link href="/p/privacy-policy">{t('privacyPolicy', 'Privacy Policy')}</Link>
                            <Link href="/p/terms-of-service">{t('termsOfService', 'Terms of Service')}</Link>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
