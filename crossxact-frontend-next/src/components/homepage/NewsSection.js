"use client";

import React, { useState, useEffect } from 'react';
import apiClient from '@/services/apiClient';
import Link from 'next/link';
import { Spin, Alert, Typography, Button, Avatar } from 'antd';
import { ArrowRightOutlined, UserOutlined } from '@ant-design/icons';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import './NewsSection.css'; // আমাদের নতুন CSS ফাইল

const { Title, Paragraph } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// নতুন কার্ড কম্পোনেন্ট
const MosaicCard = ({ post, featured = false }) => {
    // slug না থাকলে _id ব্যবহার করা হবে
    const postLink = `/news/${post.slug || post._id}`;

    return (
        <motion.div
            className={`mosaic-card-wrapper ${featured ? 'featured' : ''}`}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
        >
            <Link href={postLink} className="mosaic-card">
                <div className="card-background-image" style={{ backgroundImage: `url(${BACKEND_URL}${post.image_url})` }}></div>
                <div className="card-content-overlay">
                    <div className="card-category-tag">{post.category?.name || 'General'}</div>
                    <Title level={featured ? 2 : 4} className="card-title">{post.title}</Title>
                    <div className="card-meta-info">
                        <div className="author-info">
                            <Avatar size={24} src={post.author?.profile?.avatar_url ? `${BACKEND_URL}${post.author.profile.avatar_url}` : null} icon={<UserOutlined />} />
                            <span>{post.author?.name || 'CrossXact Team'}</span>
                        </div>
                        <span className="publish-date">{dayjs(post.publish_at).format('MMMM D, YYYY')}</span>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
};


// --- মূল সেকশন কম্পোনেন্ট ---
const NewsSection = () => {
    const { t } = useTranslation();
    const [news, setNews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchNews = async () => {
            setLoading(true);
            try {
                // আমরা কমপক্ষে ৩টি পোস্ট আনার চেষ্টা করব
                const response = await apiClient.get('/news/public/latest?limit=3');
                setNews(response.data || []);
            } catch (err) {
                setError("Could not load latest news.");
            } finally {
                setLoading(false);
            }
        };
        fetchNews();
    }, []);
    
    const renderContent = () => {
        if (loading) return <div className="loading-state"><Spin size="large"/></div>;
        if (error) return <Alert message={error} type="warning" showIcon />;
        if (news.length === 0) return <div className="empty-state">No news available right now.</div>;

        // গ্রিডের জন্য পোস্টগুলোকে ভাগ করা
        const featuredPost = news[0];
        const secondaryPosts = news.slice(1, 3);

        return (
            <div className="crystal-mosaic-grid">
                {/* বড় ফিচার্ড কার্ড */}
                {featuredPost && <MosaicCard post={featuredPost} featured={true} />}
                
                {/* ছোট সেকেন্ডারি কার্ডগুলো */}
                <div className="secondary-posts-column">
                    {secondaryPosts.map(post => <MosaicCard key={post._id} post={post} />)}
                </div>
            </div>
        );
    };
    
    return (
        <section className="news-section section-padding">
            <div className="section-container">
                 <header className="section-header">
                    <h2 className="section-title">
                        Featured <span className="highlight">Insights</span>
                    </h2>
                    <p className="section-description">
                        Our latest articles and analyses, curated to keep you ahead in the world of digital finance.
                    </p>
                </header>

                 {renderContent()}

                 {news.length > 0 && (
                     <div className="view-all-container">
                         <Link href="/blog">
                             <Button size="large" className="view-all-button">
                                 Explore All Articles <ArrowRightOutlined />
                             </Button>
                         </Link>
                     </div>
                 )}
            </div>
        </section>
    );
};

export default NewsSection;
