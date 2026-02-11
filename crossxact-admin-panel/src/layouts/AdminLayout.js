// src/layouts/AdminLayout.js (চূড়ান্ত, অপটিমাইজড এবং স্থিতিশীল সংস্করণ)

import React, { useState, useEffect } from 'react';
import { Layout, Menu, Button, Typography, message, theme } from 'antd';
import { Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import {
    DashboardOutlined, UserOutlined, TransactionOutlined, SettingOutlined,
    LogoutOutlined, SwapOutlined, FileSearchOutlined, MessageOutlined,
    BellOutlined, ReadOutlined, CreditCardOutlined, SafetyCertificateOutlined
} from '@ant-design/icons';
import { useAuth } from '../hooks/useAuth'; // <<--- ধাপ ১-এ বানানো useAuth হুকটি ইম্পোর্ট করুন

const { Header, Sider, Content } = Layout;

const AdminLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { token: antdToken } = theme.useToken(); // Ant Design থিম টোকেন

    // <<--- নতুন এবং সবচেয়ে গুরুত্বপূর্ণ পরিবর্তন ---<<
    // সরাসরি localStorage থেকে না পড়ে, আমাদের বানানো useAuth হুক থেকে ডেটা নিন।
    // এই হুকটি আমাদের user-এর তথ্য এবং logout করার একটি ফাংশন দেবে।
    const { user, logout } = useAuth();
    const adminName = user ? user.username : 'Admin'; // ইউজার থাকলে তার নাম দেখান, না থাকলে 'Admin'
    // <<--- পরিবর্তন শেষ ---<<
    
    useEffect(() => {
        // Socket.io কানেকশন আগের মতোই থাকবে
        const socket = io('http://localhost:5000');
        socket.on('connect', () => console.log('Connected to WebSocket:', socket.id));
        socket.on('new_user_registered', (data) => {
            toast.success(<span><b>New User!</b><br />{data.message}</span>, { icon: '🎉', duration: 6000 });
        });
        
        // কম্পোনেন্ট আনমাউন্ট হলে সকেট কানেকশন বন্ধ করুন
        return () => socket.disconnect();
    }, []);

    // লগ-আউট হ্যান্ডেলার এখন আমাদের বানানো `logout` হুক ফাংশনটি কল করবে।
    const handleLogout = () => {
        logout(); // স্টেট এবং localStorage পরিষ্কার করবে
        message.success('Logged out successfully');
        navigate('/login'); // লগ-ইন পেজে পাঠাবে
    };

    const menuItems = [
        { key: '/dashboard', icon: <DashboardOutlined />, label: <Link to="/dashboard">Dashboard</Link> },
        { key: '/users', icon: <UserOutlined />, label: <Link to="/users">User Management</Link> },
        { key: '/exchange-engine', icon: <SwapOutlined />, label: <Link to="/exchange-engine">Exchange Engine</Link> },
        // AdminLayout.js এর মেনু আইটেমের কী /audit-trail এর পরিবর্তে /audit-logs হবে
        { key: '/audit-logs', icon: <FileSearchOutlined />, label: <Link to="/audit-logs">Audit Trail</Link> },
        { key: '/transactions', icon: <TransactionOutlined />, label: <Link to="/transactions">Transactions</Link> },
        { key: '/testimonials', icon: <MessageOutlined />, label: <Link to="/testimonials">Testimonials</Link> },
        { key: '/news', icon: <ReadOutlined />, label: <Link to="/news">News Management</Link> },
        { key: '/notifications', icon: <BellOutlined />, label: <Link to="/notifications">Notifications</Link> },
        { key: '/roles', icon: <SafetyCertificateOutlined />, label: <Link to="/roles">Roles & Permissions</Link> },
        { key: '/settings', icon: <SettingOutlined />, label: <Link to="/settings">Settings</Link> },
    ];

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed}>
                <div style={{ height: '32px', margin: '16px', background: antdToken.colorPrimary, borderRadius: antdToken.borderRadius, textAlign: 'center', color: 'white', lineHeight: '32px', overflow: 'hidden' }}>
                    {collapsed ? 'CX' : 'CrossXact Admin'}
                </div>
                {/* আপনার UI-এর সাথে মিল রাখার জন্য আমি এখানে theme="dark" যোগ করেছি */}
                <Menu theme="dark" mode="inline" selectedKeys={[location.pathname]} items={menuItems} />
            </Sider>
            <Layout>
                <Header style={{ padding: '0 24px', background: antdToken.colorBgContainer, display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <div>
                        <Typography.Text style={{ marginRight: '16px' }}>Welcome, **{adminName}**</Typography.Text>
                        {/* Logout বাটনটিকে আরও স্পষ্ট করার জন্য আমি danger প্রপার্টি যোগ করেছি */}
                        <Button type="primary" icon={<LogoutOutlined />} onClick={handleLogout} danger>Logout</Button>
                    </div>
                </Header>
                <Content style={{ margin: '24px 16px', padding: 24, minHeight: 280, background: antdToken.colorBgContainer, borderRadius: antdToken.borderRadius }}>
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
};

export default AdminLayout;