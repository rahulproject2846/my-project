"use client";

import React, { useState, useEffect } from 'react'; // useEffect ইম্পোর্ট করা হয়েছে
import { useAuth } from '@/context/AuthContext'; // Updated import path for AuthContext
import apiClient from '@/services/apiClient'; // apiClient ইম্পোর্ট করা হয়েছে
import { Avatar, Typography, Button, Spin, Tabs, Table, Tag } from 'antd';
import { UserOutlined, EditOutlined, LockOutlined, HistoryOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Paragraph, Text } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// ট্রানজেকশন টেবিলের কলাম
const transactionColumns = [
    { title: 'Exchange ID', dataIndex: 'exchange_id', key: 'id' },
    { title: 'Date', dataIndex: 'createdAt', key: 'date', render: (date) => dayjs(date).format('DD MMM YYYY') },
    { 
        title: 'Status', 
        dataIndex: 'status', 
        key: 'status', 
        render: (status) => {
            let color = 'default';
            if (status === 'completed') {
                color = 'success';
            } else if (status === 'pending') {
                color = 'processing';
            } else if (status === 'cancelled' || status === 'refunded') {
                color = 'error';
            }
            return <Tag color={color}>{status ? status.toUpperCase() : 'N/A'}</Tag>;
        }
    },
    { 
        title: 'Sent', 
        key: 'sent', 
        render: (record) => (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {record.from_gateway?.image_url && (
                    <img 
                        src={`${BACKEND_URL}${record.from_gateway.image_url}`} 
                        alt={record.from_gateway.name} 
                        style={{ width: 20, height: 20, borderRadius: '50%' }} 
                        onError={(e) => { e.currentTarget.src = '/placeholder.svg'; }}
                    />
                )}
                {record.amount_sent} {record.from_gateway?.symbol || 'N/A'}
            </div>
        )
    },
    { 
        title: 'Received', 
        key: 'received', 
        render: (record) => (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {record.to_gateway?.image_url && (
                    <img 
                        src={`${BACKEND_URL}${record.to_gateway.image_url}`} 
                        alt={record.to_gateway.name} 
                        style={{ width: 20, height: 20, borderRadius: '50%' }} 
                        onError={(e) => { e.currentTarget.src = '/placeholder.svg'; }}
                    />
                )}
                {record.amount_received} {record.to_gateway?.symbol || 'N/A'}
            </div>
        )
    },
];


const ProfileClientPage = () => {
    const { user, loading } = useAuth();
    
    // --- পরিবর্তন শুরু: ট্রানজেকশন আনার জন্য স্টেট এবং useEffect যোগ করা হলো ---
    const [transactions, setTransactions] = useState([]);
    const [isLoadingTx, setIsLoadingTx] = useState(true); // লোডিং অবস্থা ট্র্যাক করার জন্য

    useEffect(() => {
        // শুধুমাত্র ব্যবহারকারী লগইন করা থাকলেই API কল করা হবে
        if (user) {
            setIsLoadingTx(true);
            apiClient.get('/transactions/my-history')
                .then(res => {
                    setTransactions(res.data || []);
                })
                .catch(err => {
                    console.error("Failed to fetch transaction history:", err);
                    // message.error('Could not load transaction history.'); // Ant Design message ব্যবহার করা যেতে পারে
                })
                .finally(() => {
                    setIsLoadingTx(false);
                });
        }
    }, [user]); // user অবজেক্ট পরিবর্তন হলে এটি আবার চলবে
    // --- পরিবর্তন শেষ ---

    if (loading || !user) {
        return <div className="profile-loading" style={{ textAlign: 'center', padding: '50px' }}><Spin size="large" tip="Loading user data..." /></div>;
    }

    const tabItems = [
        {
            key: '1',
            label: 'Overview',
            children: (
                <div className="profile-overview-grid">
                    <div className="crystal-pane profile-summary-pane">
                        <Avatar size={80} src={user.profile?.avatar_url ? `${BACKEND_URL}${user.profile.avatar_url}` : null} icon={<UserOutlined />} />
                        <Title level={3} style={{marginTop: 16}}>{user.profile?.full_name || user.username}</Title>
                        <Text type="secondary">Joined on {dayjs(user.createdAt).format('MMMM YYYY')}</Text>
                        <Tag color={user.kyc_status === 'VERIFIED' ? 'success' : 'warning'} style={{marginTop: 16}}>{user.kyc_status?.replace('_', ' ') || 'NOT VERIFIED'}</Tag>
                    </div>
                    <div className="crystal-pane stats-pane">
                        <Title level={5}>Transaction Summary</Title>
                        <div className="stats-grid">
                            <div><Text type="secondary">Total Transactions</Text><Title level={3}>{user.transaction_summary?.total_transactions || 0}</Title></div>
                            <div><Text type="secondary">Success Rate</Text><Title level={3}>{user.transaction_summary?.success_rate || 100}%</Title></div>
                            {/* আরও পরিসংখ্যান যোগ করা যেতে পারে */}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: '2',
            label: 'Transaction Ledger',
            children: (
                <div className="crystal-pane">
                    <Table 
                        columns={transactionColumns}
                        dataSource={transactions}
                        rowKey="_id"
                        loading={isLoadingTx} // <-- লোডিং অবস্থা টেবিলে যোগ করা হলো
                        pagination={{ pageSize: 10 }} // Pagination যোগ করা হলো
                        locale={{ emptyText: <Empty description="No transactions found." /> }} // Empty state যোগ করা হলো
                    />
                </div>
            ),
        },
        {
            key: '3',
            label: 'Settings',
            children: (
                <div className="crystal-pane">
                    <Title level={4}>Account Settings</Title>
                    <Paragraph>Update your profile information, change your password, and manage your security settings.</Paragraph>
                    <Button type="primary" icon={<EditOutlined />}>Edit Profile</Button>
                    <Button icon={<LockOutlined />} style={{marginLeft: 16}}>Change Password</Button>
                </div>
            ),
        }
    ];

    return (
        <div className="profile-page-container section-container">
            <Tabs defaultActiveKey="1" items={tabItems} className="profile-tabs" />
        </div>
    );
};

export default ProfileClientPage;
