'use client'; // অ্যানিমেশনের জন্য এটি একটি ক্লায়েন্ট কম্পোনেন্ট হবে

import React from 'react';
import Link from 'next/link';
import { Button, Typography } from 'antd';
import { motion } from 'framer-motion';
import { HomeOutlined, SearchOutlined } from '@ant-design/icons';

// আমাদের গ্লোবাল স্টাইলের সাথে সামঞ্জস্য রাখার জন্য
import './globals.css'; 

// একটি কাস্টম CSS ফাইলও তৈরি করা যেতে পারে স্টাইলিং আলাদা রাখার জন্য
// import './not-found.css'; 

const { Title, Paragraph } = Typography;

const NotFoundPage = () => {
    return (
        <main className="not-found-container">
            <motion.div
                className="not-found-content"
                initial={{ opacity: 0, y: -50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
            >
                {/* অ্যানিমেটেড ক্রিস্টাল শার্ড (CSS দিয়ে তৈরি) */}
                <motion.div 
                    className="crystal-shard"
                    animate={{ 
                        y: [0, -20, 0],
                        rotate: [0, 5, -5, 0]
                    }}
                    transition={{
                        duration: 8,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                >
                    <div className="glitch-text" data-text="404">404</div>
                </motion.div>

                <Title level={1} className="not-found-title">Page Not Found</Title>
                <Paragraph className="not-found-subtitle">
                    Oops! It seems you've followed a broken link or entered a URL that doesn't exist. Let's get you back on track.
                </Paragraph>

                <div className="not-found-actions">
                    <Link href="/" passHref>
                        <Button type="primary" size="large" icon={<HomeOutlined />}>
                            Go to Homepage
                        </Button>
                    </Link>
                    <Link href="/blog" passHref>
                        <Button size="large">
                            Explore Our Blog
                        </Button>
                    </Link>
                </div>
            </motion.div>
        </main>
    );
};

export default NotFoundPage;