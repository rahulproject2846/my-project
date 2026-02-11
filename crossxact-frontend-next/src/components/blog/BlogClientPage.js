"use client";

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Typography, Button } from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// পোস্ট কার্ড কম্পোনেন্ট
const PostCard = ({ post }) => {
    // --- চূড়ান্ত সমাধান: লিঙ্কের জন্য শুধুমাত্র _id ব্যবহার করা ---
    const postLink = `/news/${post._id}`;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.4, type: 'spring' }}
            className="blog-post-card"
        >
            <div className="card-image-placeholder" style={{ 
                backgroundImage: post.image_url ? `url(${BACKEND_URL}${post.image_url})` : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
            }}>
                {!post.image_url && <p>Image Placeholder</p>}
            </div>
            <div className="card-content">
                <Paragraph className="post-category">{post.category?.name || 'General'}</Paragraph>
                <Title level={4} className="post-title">
                    <Link href={postLink}>{post.title}</Link>
                </Title>
                <Paragraph className="post-summary" ellipsis={{ rows: 3 }}>{post.summary}</Paragraph>
                <div className="post-meta">
                    <span>{Math.ceil((post.summary || '').split(' ').length / 200)} min read</span>
                    <Link href={postLink} className="read-more-link">Read More <ArrowRightOutlined /></Link>
                </div>
            </div>
        </motion.div>
    );
};

const BlogClientPage = ({ initialPosts = [], categories = [] }) => {
    const [activeCategory, setActiveCategory] = useState('All');
    const [currentPage, setCurrentPage] = useState(1);
    const postsPerPage = 10;
    
    const filteredPosts = useMemo(() => 
        activeCategory === 'All' ? initialPosts : initialPosts.filter(p => p.category?.name === activeCategory)
    , [activeCategory, initialPosts]);

    const paginatedPosts = useMemo(() => {
        const startIndex = (currentPage - 1) * postsPerPage;
        return filteredPosts.slice(startIndex, startIndex + postsPerPage);
    }, [filteredPosts, currentPage]);
    
    const totalPages = Math.ceil(filteredPosts.length / postsPerPage);

    return (
        <>
            {/* হিরো সেকশন */}
            <section className="section-container blog-hero">
                <Title level={1} className="blog-hero-title">The Crystal <span className="highlight">Chronicle</span></Title>
                <Paragraph className="blog-hero-subtitle">
                    Your trusted source for insights, news, and analysis on the world of digital finance. Explore our archive to stay ahead of the curve.
                </Paragraph>
            </section>

            {/* ট্যাব ফিল্টার এবং পোস্ট গ্রিড */}
            <section className="section-container">
                <div className="blog-filter-tabs">
                    {categories.map(category => (
                        <button 
                            key={category} 
                            className={`filter-tab ${activeCategory === category ? 'active' : ''}`}
                            onClick={() => { setActiveCategory(category); setCurrentPage(1); }}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                <motion.div layout className="blog-posts-grid">
                    <AnimatePresence>
                        {paginatedPosts.length > 0 ? (
                            paginatedPosts.map(post => <PostCard key={post._id} post={post} />)
                        ) : (
                            <p style={{ gridColumn: '1 / -1', textAlign: 'center' }}>No posts found in this category.</p>
                        )}
                    </AnimatePresence>
                </motion.div>

                {totalPages > 1 && (
                    <div className="blog-pagination">
                        <Button 
                            icon={<ArrowLeftOutlined />} 
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(p => p - 1)}
                        >
                            Previous
                        </Button>
                        <span className="page-indicator">Page {currentPage} of {totalPages}</span>
                        <Button 
                            icon={<ArrowRightOutlined />} 
                            disabled={currentPage === totalPages}
                            onClick={() => setCurrentPage(p => p + 1)}
                        >
                            Next
                        </Button>
                    </div>
                )}
            </section>
            
            {/* সম্পর্কিত পোস্ট */}
            <section className="section-container related-posts-section">
                <header className="section-header">
                    <Title level={2} className="section-title">You Might Also Like</Title>
                </header>
                <div className="related-posts-grid">
                    {initialPosts.slice(0, 3).map(post => (
                        <div key={post._id} className="related-post-card">
                            <div className="related-image-placeholder" style={{ backgroundImage: `url(${BACKEND_URL}${post.image_url})` }}></div>
                            <div className="related-content">
                                <Paragraph className="related-category">{post.category?.name || 'General'}</Paragraph>
                                <Title level={5} className="related-title">
                                    <Link href={`/news/${post._id}`}>{post.title}</Link>
                                </Title>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </>
    );
};

export default BlogClientPage;
