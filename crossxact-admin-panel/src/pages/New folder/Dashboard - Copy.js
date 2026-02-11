// src/pages/Dashboard.js (HERO EDITION - Awaiting Upgraded API)

import React, { useEffect, useState, useCallback } from 'react';
import { Typography, Row, Col, Card, Statistic, Spin, message, DatePicker, Tabs, List, Tag } from 'antd';
import { 
    UserOutlined, TransactionOutlined, ClockCircleOutlined, DollarCircleOutlined,
    ArrowUpOutlined, ArrowDownOutlined, BarChartOutlined, CheckCircleOutlined,
    WarningOutlined
} from '@ant-design/icons';
import { 
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
    ResponsiveContainer, Bar, ComposedChart 
} from 'recharts';
import apiClient from '../api/axiosConfig';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

// Helper component for KPI Cards
const KpiCard = ({ title, value, prefix, trend, precision = 0, suffix = '' }) => {
    const isPositive = trend >= 0;
    return (
        <Card>
            <Statistic
                title={title}
                value={value}
                precision={precision}
                prefix={prefix}
                suffix={suffix}
            />
            <div style={{ marginTop: 8, fontSize: 14 }}>
                <Text style={{ color: isPositive ? 'green' : 'red' }}>
                    {isPositive ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                    <span style={{ marginLeft: 4 }}>{Math.abs(trend)}% vs last period</span>
                </Text>
            </div>
        </Card>
    );
};

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState([dayjs().subtract(30, 'day'), dayjs()]);

    const fetchDashboardData = useCallback(async (start, end) => {
        setLoading(true);
        try {
            // NOTE: Backend must be updated to accept these query params
            const response = await apiClient.get('/dashboard/stats', {
                params: {
                    startDate: start.toISOString(),
                    endDate: end.toISOString()
                }
            });
            setStats(response.data);
        } catch (error) {
            message.error('Failed to load dashboard data. Is the backend API updated?');
            // Using mock data for demonstration if API fails
            setStats(getMockData()); 
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (dateRange) {
            fetchDashboardData(dateRange[0], dateRange[1]);
        }
    }, [dateRange, fetchDashboardData]);

    const handleDateChange = (dates) => {
        if (dates) {
            setDateRange(dates);
        } else {
            // Default to last 30 days if cleared
            setDateRange([dayjs().subtract(30, 'day'), dayjs()]);
        }
    };
    
    // This is mock data for demonstration until backend is updated
    const getMockData = () => ({
        kpi: {
            totalUsers: { value: 520, trend: 2.5 },
            totalRevenue: { value: 152000, trend: -1.8 },
            pendingTransactions: { value: 25, trend: 10.0 },
            avgTransactionValue: { value: 1250, trend: 0.5 }
        },
        transactionChartData: Array.from({ length: 30 }, (_, i) => ({
            date: dayjs().subtract(30 - i, 'day').format('MMM D'),
            revenue: Math.floor(Math.random() * (12000 - 5000 + 1) + 5000),
            profit: Math.floor(Math.random() * (1200 - 500 + 1) + 500),
        })),
        gatewayHealth: [
            { name: "BKASH", reserve: 500000, status: "healthy" },
            { name: "NAGAD", reserve: 85000, status: "low" },
            { name: "ROCKET", reserve: 250000, status: "healthy" },
        ],
        recentActivities: [
            { type: "new_user", text: "User 'rahul99' just registered.", time: "2 minutes ago" },
            { type: "high_value_tx", text: "High-value transaction of ৳50,000 completed.", time: "15 minutes ago" },
            { type: "gateway_low", text: "NAGAD gateway reserve is running low.", time: "1 hour ago" },
        ]
    });

    if (loading) {
        return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
    }

    if (!stats) {
        return <p>No data available. Please ensure the backend is running and the API is updated.</p>;
    }
    
    const tabItems = [
        { 
            key: '1', 
            label: 'Revenue & Profit', 
            children: (
                <ResponsiveContainer width="100%" height={350}>
                    <ComposedChart data={stats.transactionChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis yAxisId="left" label={{ value: 'Revenue (BDT)', angle: -90, position: 'insideLeft' }} />
                        <YAxis yAxisId="right" orientation="right" label={{ value: 'Profit (BDT)', angle: -90, position: 'insideRight' }} />
                        <Tooltip />
                        <Legend />
                        <Bar yAxisId="left" dataKey="revenue" name="Daily Revenue" fill="#8884d8" />
                        <Line yAxisId="right" type="monotone" dataKey="profit" name="Daily Profit" stroke="#82ca9d" />
                    </ComposedChart>
                </ResponsiveContainer>
            )
        },
        // You can add more tabs for other charts like User Growth etc.
    ];

    return (
        <div>
            <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
                <Col>
                    <Title level={2}>Dashboard Overview</Title>
                    <Text type="secondary">Welcome back, Admin!</Text>
                </Col>
                <Col>
                    <RangePicker value={dateRange} onChange={handleDateChange} />
                </Col>
            </Row>

            <Row gutter={[24, 24]}>
                <Col xs={24} sm={12} lg={6}><KpiCard title="Total Users" value={stats.kpi.totalUsers.value} prefix={<UserOutlined />} trend={stats.kpi.totalUsers.trend} /></Col>
                <Col xs={24} sm={12} lg={6}><KpiCard title="Total Revenue" value={stats.kpi.totalRevenue.value} prefix="৳" trend={stats.kpi.totalRevenue.trend} precision={2} /></Col>
                <Col xs={24} sm={12} lg={6}><KpiCard title="Pending Transactions" value={stats.kpi.pendingTransactions.value} prefix={<ClockCircleOutlined />} trend={stats.kpi.pendingTransactions.trend} /></Col>
                <Col xs={24} sm={12} lg={6}><KpiCard title="Avg. Transaction Value" value={stats.kpi.avgTransactionValue.value} prefix="৳" trend={stats.kpi.avgTransactionValue.trend} precision={2} /></Col>
            </Row>

            <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
                <Col xs={24} lg={16}>
                    <Card title="Financial Performance">
                        <Tabs defaultActiveKey="1" items={tabItems} />
                    </Card>
                </Col>
                <Col xs={24} lg={8}>
                    <Row gutter={[24, 24]}>
                        <Col span={24}>
                            <Card title="Gateway Health">
                                <List
                                    dataSource={stats.gatewayHealth}
                                    renderItem={item => (
                                        <List.Item>
                                            <List.Item.Meta
                                                avatar={item.status === 'healthy' ? <CheckCircleOutlined style={{color: 'green'}}/> : <WarningOutlined style={{color: 'orange'}}/>}
                                                title={item.name}
                                                description={`Reserve: ৳${item.reserve.toLocaleString()}`}
                                            />
                                        </List.Item>
                                    )}
                                />
                            </Card>
                        </Col>
                        <Col span={24}>
                            <Card title="Recent Activity">
                                <List
                                    dataSource={stats.recentActivities}
                                    renderItem={item => (
                                        <List.Item>
                                            <List.Item.Meta
                                                title={item.text}
                                                description={item.time}
                                            />
                                        </List.Item>
                                    )}
                                />
                            </Card>
                        </Col>
                    </Row>
                </Col>
            </Row>
        </div>
    );
};

export default Dashboard;
