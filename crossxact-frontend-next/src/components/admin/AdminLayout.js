"use client";

import React from 'react';
import { Layout, Menu } from 'antd';
import { SettingOutlined, DashboardOutlined, UserOutlined } from '@ant-design/icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import './AdminLayout.css'; // আমরা এই নতুন CSS ফাইলটি তৈরি করব

const { Sider, Content } = Layout;

const AdminLayout = ({ children }) => {
    const pathname = usePathname();

    const menuItems = [
        { key: '/admin/dashboard', icon: <DashboardOutlined />, label: <Link href="/admin/dashboard">Dashboard</Link> },
        { key: '/admin/users', icon: <UserOutlined />, label: <Link href="/admin/users">Users</Link> },
        { key: '/admin/settings', icon: <SettingOutlined />, label: <Link href="/admin/settings">Settings</Link> },
    ];

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider width={250} className="admin-sider">
                <div className="admin-logo">
                    <Link href="/admin/dashboard">CrossXact Admin</Link>
                </div>
                <Menu 
                    theme="dark" 
                    mode="inline" 
                    items={menuItems}
                    selectedKeys={[pathname]}
                />
            </Sider>
            <Layout>
                <Content className="admin-content">
                    {children}
                </Content>
            </Layout>
        </Layout>
    );
};

export default AdminLayout;