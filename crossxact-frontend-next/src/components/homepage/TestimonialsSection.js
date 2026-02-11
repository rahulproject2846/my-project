"use client";

import React, { useState, useEffect, useRef } from 'react';
import apiClient from '@/services/apiClient';
import { Spin, Rate, Avatar, Typography, Popover, Empty, Alert } from 'antd';
import { UserOutlined, MessageOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, EffectCoverflow } from 'swiper/modules'; // EffectCoverflow ইম্পোর্ট করা হলো
import ColorThief from 'colorthief';

// --- CSS Imports ---
import 'swiper/css';
import 'swiper/css/effect-coverflow'; // Coverflow CSS ইম্পোর্ট করা হলো
import './TestimonialsSection.css'; // আমাদের নতুন CSS ফাইল

const { Paragraph, Text } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// --- TestimonialCard কম্পোনেন্ট ---
const TestimonialCard = ({ testimonial }) => {
    const [cardColor, setCardColor] = useState(null);
    const imgRef = useRef(null);

    const authorName = testimonial.user?.username || testimonial.author_name || 'Verified User';
    const avatarUrl = testimonial.user?.profile?.avatar_url ? `${BACKEND_URL}${testimonial.user.profile.avatar_url}` : null;
    const exchange = testimonial.exchange_id;

    const extractColor = () => {
        const img = imgRef.current;
        if (img && img.complete) {
            try {
                const colorThief = new ColorThief();
                const dominantColor = colorThief.getColor(img);
                if (dominantColor) {
                    setCardColor(dominantColor.join(','));
                }
            } catch (e) {
                console.error("ColorThief couldn't process image.", e);
            }
        }
    };

    const popoverContent = (
        <div>
            Exchanged: <span>{exchange?.amount_sent?.toFixed(2) || 'N/A'} {exchange?.from_gateway?.symbol}</span><br />
            Received: <span>{exchange?.amount_received?.toFixed(2) || 'N/A'} {exchange?.to_gateway?.symbol}</span>
        </div>
    );

    const startGradient = cardColor ? `rgba(${cardColor}, 0.1)` : 'var(--surface-glass)';
    const endGradient = cardColor ? `rgba(${cardColor}, 0.05)` : 'rgba(var(--bg-secondary-rgb), 0.5)';

    return (
        <motion.div className="testimonial-crystal-card" style={{ '--card-gradient-start': startGradient, '--card-gradient-end': endGradient }} whileHover={{ scale: 1.02 }}>
            <div className="testimonial-card__header">
                <Avatar size={48} icon={<UserOutlined />} src={avatarUrl && <img ref={imgRef} src={avatarUrl} crossOrigin="anonymous" alt={authorName} onLoad={extractColor} />} />
                <div className="testimonial-card__author-info">
                    <Text strong className="author-name">{authorName}</Text>
                    <Rate disabled defaultValue={testimonial.rating} />
                    {exchange &&
                        <Popover content={popoverContent} title="Verified Transaction" trigger="hover">
                            <div className="verified-badge"><CheckCircleOutlined /> Verified Exchange</div>
                        </Popover>
                    }
                </div>
            </div>
            <Paragraph className="testimonial-card__comment">{testimonial.comment}</Paragraph>
            {testimonial.admin_reply && (
                <div className="testimonial-card__admin-reply">
                    <Text strong className="admin-reply-label"><MessageOutlined /> Support Team</Text>
                    <Text type="secondary">{testimonial.admin_reply}</Text>
                </div>
            )}
        </motion.div>
    );
};

// --- মূল সেকশন কম্পোনেন্ট ---
const TestimonialsSection = () => {
    const { t } = useTranslation();
    const [testimonials, setTestimonials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchTestimonials = async () => {
            setLoading(true);
            try {
                const response = await apiClient.get('/testimonials/public/latest_detailed');
                setTestimonials(response.data || []);
            } catch (err) {
                console.error("Could not load testimonials:", err);
                setError("Failed to load testimonials. Please try again later.");
            } finally {
                setLoading(false);
            }
        };
        fetchTestimonials();
    }, []);

    const renderContent = () => {
        if (loading) return <div style={{ textAlign: 'center', padding: '50px 0' }}><Spin size="large" /></div>;
        if (error) return <Alert message={error} type="warning" showIcon />;
        if (testimonials.length === 0) return <Empty description={t('noTestimonialsFound', 'No customer testimonials available yet.')} />;

        return (
            <motion.div className="celestial-carousel-wrapper" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
                <Swiper
                    modules={[Autoplay, EffectCoverflow]}
                    effect="coverflow"
                    loop={true}
                    grabCursor={true}
                    centeredSlides={true}
                    slidesPerView="auto"
                    speed={6500}
                    autoplay={{
                        delay: 5000,
                        disableOnInteraction: false,
                    }}
                    coverflowEffect={{
                        rotate: 30,
                        stretch: 0,
                        depth: 100,
                        modifier: 1,
                        slideShadows: false,
                    }}
                    className="celestial-carousel"
                >
                    {testimonials.map((testimonial) => (
                        <SwiperSlide key={testimonial._id}><TestimonialCard testimonial={testimonial} /></SwiperSlide>
                    ))}
                </Swiper>
            </motion.div>
        );
    };

    return (
        <section className="testimonials-section section-container">
            <header className="section-header">
                <h2 className="section-title">
                    Voices of <span className="highlight">Trust</span>
                </h2>
                <p className="section-description">
                    Hear directly from our valued users. These are the real stories that shape our service and drive our commitment to excellence.
                </p>
            </header>
            {renderContent()}
        </section>
    );
};

export default TestimonialsSection;
