"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import apiClient from '@/services/apiClient';
import { useTypewriter } from '@/hooks/useTypewriter';
import Link from 'next/link';
import { InfoCircleOutlined, CloseOutlined, SoundOutlined, StopOutlined } from '@ant-design/icons';
import './NotificationBar.css';

// ছোট অডিও ফাইল Base64 হিসেবে এনকোড করা
const notificationSound = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU3LjgyLjEwMAAAAAAAAAAAAAAA//tAwAAAAAAAAAAAAAAAAAAAAAAAABoAcgAAAA8AAAAAAA8c3VmMEM4AAGs//tAwRAgAAABAAAAP0VDRENUT1IAAAAAmQ//tAwRABgAAANsAAABsAAABoYVBDAgAAABAAAAASAAAAZGFWTEFTIAAAAFgAAAAAAAAAAADYBwAAAGQAAAANYAAAAkQNwUyNJFAASgCAABJABpAANJ//tAwbwAQAAAkwAZyYAAA1sAAA1gAAxTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tAwZwQ0VzVTkAAAAAExEBEQDgAAABmQCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//tAwWwA4MBylmQDbr9/////3///////+5+4v8/p3//+v//////////////////8AAABMYXZjBQCjMgAAAAAAAAAANUJCQkBCAFVVVSAAAAAA//tAwYwAkJmCJ5ghBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEs=";

const NotificationBar = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isDismissed, setIsDismissed] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    
    // নতুন স্টেট: পালস অ্যানিমেশন ট্রিগার করার জন্য
    const [pulse, setPulse] = useState(false);

    const audioRef = useRef(null);

    // ডেটা Fetching
    useEffect(() => {
        apiClient.get('/notifications/public/active').then(res => {
            setNotifications(res.data || []);
        }).catch(err => console.error("Failed to fetch notifications:", err))
          .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (sessionStorage.getItem('notificationDismissed_v2') === 'true') {
            setIsDismissed(true);
        }
    }, []);

    // ক্যারাউজেল লজিক
    useEffect(() => {
        if (notifications.length > 1 && !loading) {
            const getDelay = (text = "") => (text.split(' ').length * 300) + 2500; // সামান্য বেশি ডিলে
            const timer = setTimeout(() => {
                setCurrentIndex(prev => (prev + 1) % notifications.length);
                setPulse(true); // পরবর্তী নোটিফিকেশনের জন্য পালস ট্রিগার
            }, getDelay(notifications[currentIndex]?.message_en));
            return () => clearTimeout(timer);
        }
    }, [currentIndex, notifications, loading]);

    const notificationTexts = useMemo(() => notifications.map(n => n.message_en), [notifications]);
    const typedText = useTypewriter([notificationTexts[currentIndex] || ''], { loop: false, typeSpeed: 40 });

    // সাউন্ড এবং পালস ইফেক্ট
    useEffect(() => {
        if (typedText.length === 1 && soundEnabled && !isDismissed) {
            audioRef.current?.play().catch(e => console.log("Audio play prevented by browser"));
        }
        if (pulse) {
            const timer = setTimeout(() => setPulse(false), 500); // অ্যানিমেশন শেষে পালস বন্ধ করা
            return () => clearTimeout(timer);
        }
    }, [typedText.length, soundEnabled, isDismissed, pulse]);

    const handleDismiss = (e) => {
        e.stopPropagation();
        setIsDismissed(true);
        sessionStorage.setItem('notificationDismissed_v2', 'true');
    };

    if (loading || notifications.length === 0 || isDismissed) return null;

    const currentNotification = notifications[currentIndex];

    return (
        <div className={`crystal-beacon-wrapper ${isDismissed ? 'dismissed' : ''}`}>
            <audio ref={audioRef} src={notificationSound} preload="auto" />
            
            <div className="crystal-beacon">
                <div className="beacon-glare"></div>
                
                {/* কাইনেটিক পালস আইকন */}
                <div className={`beacon-icon-wrapper ${pulse ? 'pulse' : ''}`}>
                    <InfoCircleOutlined className="beacon-icon" />
                </div>

                <div className="beacon-carousel-viewport">
                    <span className="beacon-text">{typedText}</span>
                    <span className="blinking-cursor">|</span>
                    {/* লিঙ্কের জন্য স্থান */}
                    {currentNotification.link && (
                        <Link href={currentNotification.link} className="beacon-details-link">
                            Learn More →
                        </Link>
                    )}
                </div>

                <div className="beacon-controls">
                    {/* হলোগ্রাফিক ডটস */}
                    {notifications.length > 1 && (
                        <div className="holographic-dots">
                            {notifications.map((_, index) => (
                                <div 
                                    key={index} 
                                    className={`dot ${currentIndex === index ? 'active' : ''}`} 
                                    onClick={(e) => { e.stopPropagation(); setCurrentIndex(index); }} 
                                />
                            ))}
                        </div>
                    )}
                    {/* সাউন্ড ও ডিসমিস বাটন */}
                    <button onClick={(e) => {e.stopPropagation(); setSoundEnabled(!soundEnabled)}} className="control-btn sound-toggle">
                        {soundEnabled ? <SoundOutlined /> : <StopOutlined />}
                    </button>
                    <button onClick={handleDismiss} className="control-btn dismiss-btn">
                        <CloseOutlined />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default NotificationBar;
