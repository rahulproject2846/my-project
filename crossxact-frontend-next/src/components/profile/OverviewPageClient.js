"use client";

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Typography, Spin, Button, Tag, List, Avatar, Input, Alert } from 'antd';
import { 
    SafetyCertificateOutlined, GoogleOutlined, LockOutlined, AlertOutlined, 
    ArrowRightOutlined, UserOutlined 
} from '@ant-design/icons';
import Link from 'next/link';
import { motion } from 'framer-motion';
import apiClient from '@/services/apiClient';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const { Title, Text, Paragraph } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const OverviewPageClient = () => {
    const { user, loading } = useAuth();
    const [recentTxs, setRecentTxs] = useState([]);
    const [loadingTxs, setLoadingTxs] = useState(true);

    useEffect(() => {
        if (user) {
            // Fetch more to be safe, but will only show 3 on the frontend
            apiClient.get('/transactions/my-history?limit=10')
                .then(res => setRecentTxs(res.data || []))
                .finally(() => setLoadingTxs(false));
        }
    }, [user]);

    if (loading || !user) {
        return <div className="page-loading"><Spin /></div>;
    }

    const recentLogins = [ { os: 'Windows', browser: 'Chrome', location: 'Bangladesh', time: '2025-08-15, 17:04:49', ip: '103.22.XX.XX' } ];
    const activeVouchers = [ { title: 'Transection Fee Discount - 20%', expires: '2025-09-20' } ];

    return (
        <div className="overview-page-container">
            {/* --- Header --- 
            <header className="overview-header-v2">
                <Avatar size={48} src={user.profile?.avatar_url ? `${BACKEND_URL}${user.profile.avatar_url}` : null} icon={<UserOutlined />} />
                <div className="header-user-info">
                    <Text>Hello,</Text>
                    <Title level={4}>{user.profile?.full_name || user.username}</Title>
                </div>
                <div className="header-details-grid">
                    <div className="header-stat"><Text type="secondary">UID</Text><Text strong>{user._id.slice(-6).toUpperCase()}</Text></div>
                    <div className="header-stat"><Text type="secondary">Sign-up Time</Text><Text strong>{dayjs(user.createdAt).format('YYYY-MM-DD')}</Text></div>
                    <div className="header-stat"><Text type="secondary">Email</Text><Text strong>{user.email}</Text></div>
                </div>
            </header>*/}

            {/* --- Dashboard Grid --- */}
            <div className="overview-dashboard-grid-v4">
                {/* --- কলাম ১ --- */}
                <div className="dashboard-column">
                    <motion.div className="dashboard-card-v2 verification-card-v2">
                        <div className="card-header">
                            <Title level={5}>Identity Verification</Title>
                            <Link href="/profile/settings">More &gt;</Link>
                        </div>
                        <SafetyCertificateOutlined className="verification-icon" />
                        <Paragraph>Complete identity verification to unlock more features.</Paragraph>
                        <div className="verification-buttons">
                            <Button>Corporate Verification</Button>
                            <Button type="primary">Individual Verification</Button>
                        </div>
                    </motion.div>
                    <motion.div className="dashboard-card-v2 recent-activity-list-card">
                        <div className="card-header">
                            <Title level={5}>Recent Logins</Title>
                            <Link href="#">History &gt;</Link>
                        </div>
                        <List
                            dataSource={recentLogins}
                            renderItem={item => (
                                <List.Item>
                                    <Text>{item.browser} on {item.os} ({item.location})</Text>
                                    <Text type="secondary">{item.time}</Text>
                                </List.Item>
                            )}
                        />
                    </motion.div>
                    <motion.div className="dashboard-card-v2 voucher-card-v2">
                        <div className="card-header"><Title level={5}>Voucher Information</Title></div>
                        <Paragraph>Your Voucher Balance: <Text strong>$ 0.00</Text></Paragraph>
                        <List
                            header={<Text strong>Active Vouchers</Text>}
                            dataSource={activeVouchers}
                            renderItem={item => (<List.Item>{item.title}<Button size="small" type="primary">Redeem</Button></List.Item>)}
                        />
                         <div className="voucher-input-group">
                            <Input placeholder="Enter Voucher Code" />
                            <Button>Apply</Button>
                        </div>
                       <Alert message="Your voucher will expire soon!" type="warning" showIcon style={{marginTop: 16}}/>
                    </motion.div>
                    {/* --- নতুন অ্যানিমেটেড Learn & Earn কার্ড --- */}
<motion.div className="dashboard-card-v2 learn-card-v2 animated-learn-card">
    {/* ভাসমান অ্যানিমেটেড আকারগুলো */}
    <div className="animated-shape shape-1"></div>
    <div className="animated-shape shape-2"></div>
    <div className="animated-shape shape-3"></div>
    
    {/* টেক্সট কন্টেন্ট */}
    <div className="card-content-wrapper">
        <Title level={4}>Learn Crypto <ArrowRightOutlined/></Title>
        <Paragraph>Through The Simplest Words.</Paragraph>
    </div>
</motion.div>
                </div>
                
                {/* --- কলাম ২ --- */}
                <div className="dashboard-column">
                    <motion.div className="dashboard-card-v2 security-card-v2">
                         <div className="card-header">
                            <Title level={5}>Security Strength</Title>
                            <Tag color="warning">Low</Tag>
                        </div>
                        <div className="security-items-grid-v2">
                            <div className="security-item"><LockOutlined/><span>Login 2-Step Verification</span><Button size="small">Verify</Button></div>
                            <div className="security-item"><GoogleOutlined/><span>Google Authenticator</span><Button size="small">N/A</Button></div>
                            <div className="security-item"><LockOutlined/><span>Password Strength</span><Button size="small">Change</Button></div>
                            <div className="security-item"><AlertOutlined/><span>Anti-Phishing Code</span><Button size="small">N/A</Button></div>
                        </div>
                    </motion.div>
                    
                    <motion.div className="dashboard-card-v2 recent-activity-list-card tall-card">
                        <div className="card-header">
                            <Title level={5}>Recent Transactions</Title>
                            <Link href="/profile/ledger">View Full Ledger &gt;</Link>
                        </div>
                        <List
                            loading={loadingTxs}
                            dataSource={recentTxs.slice(0, 15)}
                            renderItem={item => (
                                <List.Item>
                                    <div className="tx-list-item-content">
                                        <Avatar.Group maxCount={2} size="small">
                                            <Avatar src={`${BACKEND_URL}${item.from_gateway.image_url}`} />
                                            <Avatar src={`${BACKEND_URL}${item.to_gateway.image_url}`} />
                                        </Avatar.Group>
                                        <Text>{item.amount_sent} {item.from_gateway.symbol} → {item.amount_received.toFixed(2)} {item.to_gateway.symbol}</Text>
                                    </div>
                                    <Text type="secondary">{dayjs(item.createdAt).fromNow()}</Text>
                                </List.Item>
                            )}
                        />
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default OverviewPageClient;