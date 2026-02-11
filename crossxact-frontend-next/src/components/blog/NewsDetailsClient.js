"use client";

import React from 'react';
import Link from 'next/link';
import { Typography, Tag } from 'antd'; // Spin সরানো হলো কারণ ডেটা না পেলে সার্ভার 404 দেখাবে
import { motion } from 'framer-motion';
import { UserOutlined, CalendarOutlined, ClockCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Paragraph } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const NewsDetailsClient = ({ post, relatedPosts }) => {
    // যেহেতু সার্ভার কম্পোনেন্ট ডেটা না পেলে 404 পেজ দেখাবে,
    // তাই ক্লায়েন্ট কম্পোনেন্টে পৌঁছানোর সময় 'post' সবসময় উপস্থিত থাকবে।
    // তাই এখানে আর স্পিনারের প্রয়োজন নেই।

    const readTime = Math.ceil((post.content || '').split(' ').length / 200);

    return (
        <>
            {/* সেকশন ১: Hero */}
            <header className="details-hero-section" style={{ backgroundImage: post.image_url ? `url(${BACKEND_URL}${post.image_url})` : 'none' }}>
                <div className="hero-overlay"></div>
                <motion.div 
                    className="section-container hero-content"
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                >
                    <Tag className="hero-category-tag">{post.category?.name || 'News'}</Tag>
                    <Title level={1} className="hero-title">{post.title}</Title>
                    <div className="hero-meta">
                        <div className="meta-item">
                            <UserOutlined />
                            <span>{post.author?.name || 'CrossXact Team'}</span>
                        </div>
                        <div className="meta-item">
                            <CalendarOutlined />
                            <span>{dayjs(post.createdAt).format('MMMM D, YYYY')}</span>
                        </div>
                        <div className="meta-item">
                            <ClockCircleOutlined />
                            <span>{readTime} min read</span>
                        </div>
                    </div>
                </motion.div>
            </header>

            {/* সেকশন ২: মূল প্রবন্ধ */}
            <div className="section-container article-layout">
                <article className="crystal-manuscript-panel">
                    {/* বিষয়বস্তু রেন্ডারিং */}
                    <div className="article-content" dangerouslySetInnerHTML={{ __html: post.content }} />
                </article>
            </div>
            
            {/* সেকশন ৩: সম্পর্কিত পোস্ট */}
            <section className="section-container related-posts-section">
                <header className="section-header">
                    <Title level={2} className="section-title">Continue Your Journey</Title>
                </header>
                <div className="related-posts-grid">
                    {relatedPosts && relatedPosts.filter(p => p._id !== post._id).map(related => (
                         <div key={related._id} className="related-post-card">
                             <div className="related-image-placeholder" style={{backgroundImage: `url(${BACKEND_URL}${related.image_url})`}}></div>
                             <div className="related-content">
                                 <Paragraph className="related-category">{related.category?.name || 'General'}</Paragraph>
                                 <Title level={5} className="related-title"><Link href={`/news/${related.slug}`}>{related.title}</Link></Title>
                             </div>
                         </div>
                    ))}
                </div>
            </section>
        </>
    );
};

export default NewsDetailsClient;