"use client";

import React from 'react';
import { Menu, Avatar, Typography } from 'antd';
import { UserOutlined, AppstoreOutlined, HistoryOutlined, FormOutlined, SettingOutlined } from '@ant-design/icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const { Title } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const ProfileSidebar = ({ user }) => {
    const pathname = usePathname();

    const menuItems = [
        { key: '/profile', icon: <AppstoreOutlined />, label: <Link href="/profile">Overview</Link> },
        { key: '/profile/ledger', icon: <HistoryOutlined />, label: <Link href="/profile/ledger">Transaction Ledger</Link> },
        { key: '/profile/testimonials', icon: <FormOutlined />, label: <Link href="/profile/testimonials">My Testimonials</Link> },
        { key: '/profile/settings', icon: <SettingOutlined />, label: <Link href="/profile/settings">Settings</Link> },
    ];

    return (
        // --- **চূড়ান্ত সমাধান:** নতুন, একীভূত সাইডবার কাঠামো ---
        <aside className="unified-profile-sidebar">
            <div className="sidebar-user-profile">
                <Avatar size={64} src={user?.profile?.avatar_url ? `${BACKEND_URL}${user.profile.avatar_url}` : null} icon={<UserOutlined />} />
                <Title level={5} className="sidebar-user-name">{user?.profile?.full_name || user?.username}</Title>
            </div>
            <Menu 
                mode="inline" 
                items={menuItems}
                selectedKeys={[pathname]}
                className="sidebar-nav-menu"
            />
        </aside>
    );
};

export default ProfileSidebar;