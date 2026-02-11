"use client";

import React from 'react';
import { Typography, Avatar } from 'antd';
import { motion } from 'framer-motion';
import { SafetyCertificateOutlined, EyeOutlined, BulbOutlined } from '@ant-design/icons';
import './page.css'; // আমাদের নতুন CSS ফাইল

const { Title, Paragraph } = Typography;

// অ্যানিমেশনের জন্য Framer Motion ভ্যারিয়েন্ট
const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2 } }
};
const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
};

const AboutPage = () => {

    const teamMembers = [
        { name: 'Alex Maxwell', title: 'Founder & CEO' },
        { name: 'Jasmine Kaur', title: 'Lead Backend Engineer' },
        { name: 'Chen Wei', title: 'Head of Security' },
    ];

    return (
        <main className="about-page-main">
            {/* সেকশন ১: হিরো / ইন্ট্রো */}
            <motion.section 
                className="section-container about-hero"
                initial={{ opacity: 0, y: -50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
            >
                <Title level={1} className="about-hero-title">The Story of <span className="highlight">CrossXact</span></Title>
                <Paragraph className="about-hero-subtitle">
                    We are not just an exchange; we are architects of a new financial paradigm. Founded on the principles of absolute security and radical transparency, our mission is to make digital currency exchange as seamless and trustworthy as the technology it's built upon.
                </Paragraph>
            </motion.section>

            {/* সেকশন ২: ভিডিও / ইমেজ প্লেসহোল্ডার */}
            <motion.section 
                className="section-container"
                initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }}
                variants={itemVariants}
            >
                <div className="media-placeholder">
                    <p>Video Placeholder [1280x720]</p>
                </div>
            </motion.section>

            {/* সেকশন ৩: আমাদের মূলনীতি */}
            <section className="section-container">
                <header className="section-header">
                    <Title level={2} className="section-title">Our Core Principles</Title>
                </header>
                <motion.div 
                    className="principles-grid"
                    initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
                    variants={containerVariants}
                >
                    <motion.div variants={itemVariants} className="principle-card">
                        <SafetyCertificateOutlined className="principle-icon" />
                        <Title level={4}>Unyielding Security</Title>
                        <Paragraph>Every transaction is protected by multi-layer security protocols, ensuring your assets are always safe.</Paragraph>
                    </motion.div>
                    <motion.div variants={itemVariants} className="principle-card">
                        <EyeOutlined className="principle-icon" />
                        <Title level={4}>Radical Transparency</Title>
                        <Paragraph>From our reserves to our fees, we believe in complete clarity. What you see is what you get.</Paragraph>
                    </motion.div>
                    <motion.div variants={itemVariants} className="principle-card">
                        <BulbOutlined className="principle-icon" />
                        <Title level={4}>Constant Innovation</Title>
                        <Paragraph>We are relentlessly pushing the boundaries of technology to create a faster, smarter, and more intuitive platform.</Paragraph>
                    </motion.div>
                </motion.div>
            </section>

            {/* সেকশন ৪: টিমের সাথে পরিচিতি */}
            <section className="section-container">
                 <header className="section-header">
                    <Title level={2} className="section-title">The Architects</Title>
                </header>
                <motion.div 
                    className="team-grid"
                    initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}
                    variants={containerVariants}
                >
                    {teamMembers.map((member, index) => (
                        <motion.div key={index} variants={itemVariants} className="team-member-card">
                            <div className="team-image-placeholder"><p>Image Placeholder [250x250]</p></div>
                            <Title level={5} className="team-member-name">{member.name}</Title>
                            <Paragraph type="secondary" className="team-member-title">{member.title}</Paragraph>
                        </motion.div>
                    ))}
                </motion.div>
            </section>
        </main>
    );
};

export default AboutPage;