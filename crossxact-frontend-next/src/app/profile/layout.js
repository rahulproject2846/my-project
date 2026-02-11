"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Spin, Menu, Avatar, Typography } from 'antd';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserOutlined, AppstoreOutlined, HistoryOutlined, FormOutlined, SettingOutlined } from '@ant-design/icons';
import './ProfileLayout.css';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const ProfileLayout = ({ children }) => {
    const { loading, user, isLoggedIn } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (!loading && !isLoggedIn) {
            router.push('/');
        }
    }, [loading, isLoggedIn, router]);

    if (loading || !user) {
        return (
            <div className="profile-layout-background full-page-loader">
                <Spin size="large" tip="Loading Profile..." />
            </div>
        );
    }
    
    const menuItems = [
        { key: '/profile', icon: <AppstoreOutlined />, label: <Link href="/profile">Overview</Link> },
        { key: '/profile/ledger', icon: <HistoryOutlined />, label: <Link href="/profile/ledger">Transaction Ledger</Link> },
        { key: '/profile/testimonials', icon: <FormOutlined />, label: <Link href="/profile/testimonials">My Testimonials</Link> },
        { key: '/profile/settings', icon: <SettingOutlined />, label: <Link href="/profile/settings">Settings</Link> },
    ];
    
    return (
        <div className="profile-layout-background">
            <main className="profile-hub-container section-container">
                
                {/* --- **চূড়ান্ত সমাধান:** নতুন প্রোফাইল হেডার --- */}
                <header className="profile-page-header">
                    <div className="user-greeting">
                        <Avatar size={48} src={user.profile?.avatar_url ? `${BACKEND_URL}${user.profile.avatar_url}` : null} icon={<UserOutlined />} />
                        <div>
                            <Text>Hello,</Text>
                            <Title level={4}>{user.profile?.full_name || user.username}</Title>
                        </div>
                    </div>
                    <nav className="profile-nav-bar">
                    <Menu 
                        mode="horizontal" 
                        items={menuItems}
                        selectedKeys={[pathname]}
                        className="profile-nav-menu"
                    />
                </nav>
                    <div className="user-meta-details">
                        <div className="meta-item"><Text type="secondary">UID</Text><Text strong>{user._id.slice(-6).toUpperCase()}</Text></div>
                        <div className="meta-item"><Text type="secondary">Sign-up Time</Text><Text strong>{dayjs(user.createdAt).format('YYYY-MM-DD')}</Text></div>
                        <div className="meta-item"><Text type="secondary">Email</Text><Text strong>{user.email}</Text></div>
                    </div>
                </header>

                {/* --- নতুন অনুভূমিক নেভিগেশন বার --- 
                <nav className="profile-nav-bar">
                    <Menu 
                        mode="horizontal" 
                        items={menuItems}
                        selectedKeys={[pathname]}
                        className="profile-nav-menu"
                    />
                </nav>*/}

                {/* মূল কন্টেন্ট এখানে রেন্ডার হবে */}
                <div className="profile-content-area">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default ProfileLayout;