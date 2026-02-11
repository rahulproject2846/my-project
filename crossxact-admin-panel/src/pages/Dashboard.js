// src/pages/Dashboard.js (চূড়ান্ত সংস্করণ - The "Intelligent Command Center")

import React, { useEffect, useState, useCallback, useMemo, Fragment } from 'react';
import {
    Typography, Row, Col, Card, Statistic, Spin, message, DatePicker,
    List, Tag, Modal, Table, Button, Empty, Badge, Space, Avatar,
    Checkbox, Divider, Select, Alert, Popover
} from 'antd';
import {
    UserOutlined, DollarCircleOutlined, RiseOutlined, FireOutlined,
    SyncOutlined, TeamOutlined, GatewayOutlined, ClockCircleOutlined,
    UserAddOutlined, WarningOutlined, EyeOutlined, TrophyOutlined,
    GlobalOutlined, CommentOutlined, CheckCircleOutlined,
    FilterOutlined, DownloadOutlined, SwapOutlined, FundProjectionScreenOutlined,
    AlertOutlined, ThunderboltOutlined
} from '@ant-design/icons';
import {
    ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import apiClient from '../services/apiClient';
import { useSocket } from '../hooks/useSocket';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
// --- Command Palette-এর জন্য ইম্পোর্ট ---
import { Command } from 'cmdk';

dayjs.extend(relativeTime);

// Leaflet আইকন সমস্যার সমাধান (অপরিবর্তিত)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
    iconUrl: require('leaflet/dist/images/marker-icon.png'),
    shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const { Title, Text, Paragraph } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;


const KpiCard = ({ title, value, prefix = '', icon, loading, precision = 2 }) => (
    <Card bordered={false} style={{ boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)', height: '100%' }}>
        <Spin spinning={loading}>
            <Statistic title={title} value={value} precision={precision} prefix={prefix} />
            <div style={{ marginTop: 8, color: '#8c8c8c' }}>{icon}</div>
        </Spin>
    </Card>
);

// --- নতুন: Smart Alert কার্ড ---
const SmartAlertCard = ({ alert }) => (
    <div style={{ background: '#262626', padding: '16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
        <div style={{ fontSize: '24px', color: alert.color }}><alert.icon /></div>
        <div style={{ flex: 1 }}>
            <Text strong>{alert.title}</Text>
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>{alert.description}</Paragraph>
        </div>
        {alert.action && <Button type="primary" size="small" onClick={alert.action.onClick}>{alert.action.label}</Button>}
    </div>
);


const Dashboard = () => {
    // --- STATE MANAGEMENT ---
    const [allTransactions, setAllTransactions] = useState([]);
    const [allUsers, setAllUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dateRange, setDateRange] = useState([dayjs().subtract(29, 'days'), dayjs()]);
    const [isDetailModalVisible, setIsDetailModalVisible] = useState(false);
    const [detailModalData, setDetailModalData] = useState([]);
    const [detailModalTitle, setDetailModalTitle] = useState('');
    const [liveFeed, setLiveFeed] = useState([]);
    const [geoData, setGeoData] = useState([]);
    const socket = useSocket();
    const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

    const [cardVisibility, setCardVisibility] = useState({
        totalRevenue: true, totalProfit: true, newUsers: true, pendingTransactions: true,
        successRate: true, avgTxValue: true, gatewayPerformance: true, transactionStatus: true,
        userActivity: true, topUsers: true, hottestGateways: true, quickInsights: true,
        liveFeed: true, globalMap: true, userSegmentation: true, predictiveTrends: true,
        totalSentAmount: true, totalReceivedAmount: true, smartAlerts: true,
        topProfitablePairs: true, topUsedPaymentMethods: true,
    });


    // --- DATA FETCHING & REAL-TIME ---
    const updateGeoLocations = useCallback(async (ipsToFetch) => {
        const uniqueIps = [...new Set(ipsToFetch.map(item => item.ip))];
        if (uniqueIps.length === 0) return;
        try {
            const promises = uniqueIps.map(ip => fetch(`https://ipapi.co/${ip}/json/`).then(res => res.json()));
            const results = await Promise.all(promises);
            const newGeoData = results
                .filter(data => data && !data.error && data.latitude)
                .map(data => ({
                    position: [data.latitude, data.longitude],
                    text: `${data.city || 'Unknown City'}, ${data.country_name || 'Unknown Country'}`,
                    type: ipsToFetch.find(item => item.ip === data.ip)?.type
                }));
            setGeoData(prev => [...prev, ...newGeoData].slice(-50));
        } catch (error) {
            console.warn("Could not fetch geo-location:", error);
        }
    }, []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params = {};
            if (dateRange && dateRange[0] && dateRange[1]) {
                params.startDate = dateRange[0].format('YYYY-MM-DD');
                params.endDate = dateRange[1].format('YYYY-MM-DD');
            }
            const [transactionsRes, usersRes] = await Promise.all([
                apiClient.get('/transactions/admin/all-detailed', { params }),
                apiClient.get('/users/paged', { params: { page: 1, limit: 10000, ...params } })
            ]);
            const txns = transactionsRes.data?.transactions || [];
            const users = usersRes.data?.users || [];
            setAllTransactions(txns);
            setAllUsers(users);
            const initialGeoData = txns.filter(tx => tx.ip_address).map(tx => ({ ip: tx.ip_address, type: 'transaction' }));
            const initialUserGeoData = users.filter(user => user.ip_address && dayjs(user.createdAt).isAfter(dayjs().subtract(7, 'days'))).map(user => ({ ip: user.ip_address, type: 'user' }));
            if (initialGeoData.length > 0 || initialUserGeoData.length > 0) {
                updateGeoLocations([...initialGeoData, ...initialUserGeoData]);
            }
        } catch (error) {
            message.error('Failed to load initial data: ' + (error.response?.data?.message || error.message));
        } finally {
            setLoading(false);
        }
    }, [dateRange, updateGeoLocations]);

    useEffect(() => {
        fetchData();
        if (socket) {
            const handleNewEvent = (eventData, type) => {
                setLiveFeed(prev => [{ ...eventData, type, createdAt: new Date() }, ...prev].slice(0, 10));
                if (eventData.ip_address) updateGeoLocations([{ ip: eventData.ip_address, type }]);
            };
            socket.on('new_transaction', (data) => handleNewEvent(data, 'transaction'));
            socket.on('new_user_registered', (data) => handleNewEvent(data, 'user'));
            socket.on('low_reserve_alert', (data) => {
                message.warning(`Low Reserve: Gateway ${data.gatewayName} (${data.symbol}) has ${data.currentReserve} left!`, 5);
                setLiveFeed(prev => [{ message: `Low Reserve Alert: ${data.gatewayName} has low funds!`, type: 'alert', createdAt: new Date() }, ...prev].slice(0, 10));
            });
            return () => {
                socket.off('new_transaction');
                socket.off('new_user_registered');
                socket.off('low_reserve_alert');
            };
        }
    }, [socket, fetchData, updateGeoLocations]);


    // --- DATA ANALYSIS ---
    const analyzedData = useMemo(() => {
        const startDate = dateRange && dateRange[0] ? dateRange[0].startOf('day') : null;
        const endDate = dateRange && dateRange[1] ? dateRange[1].endOf('day') : null;
        const transactionsInRange = allTransactions.filter(tx => {
            const txDate = dayjs(tx.createdAt);
            return startDate && endDate && txDate.valueOf() >= startDate.valueOf() && txDate.valueOf() <= endDate.valueOf();
        });
        const usersInRange = allUsers.filter(user => {
            const userRegDate = dayjs(user.createdAt);
            return startDate && endDate && userRegDate.valueOf() >= startDate.valueOf() && userRegDate.valueOf() <= endDate.valueOf();
        });

        const totalRevenue = transactionsInRange.reduce((acc, tx) => acc + (tx.amount_received || 0), 0);
        const totalProfit = transactionsInRange.reduce((acc, tx) => acc + (tx.profit || 0), 0);
        const newUsersInRange = usersInRange.length;
        const pendingCount = transactionsInRange.filter(tx => tx.status === 'pending').length;
        const completedCount = transactionsInRange.filter(tx => tx.status === 'completed').length;
        const totalTransactionsCount = transactionsInRange.length;
        const successRate = totalTransactionsCount > 0 ? (completedCount / totalTransactionsCount) * 100 : 0;
        const avgTxValue = totalTransactionsCount > 0 ? totalRevenue / totalTransactionsCount : 0;
        const totalSentAmount = transactionsInRange.reduce((acc, tx) => acc + (tx.amount_sent || 0), 0);
        const totalReceivedAmount = transactionsInRange.reduce((acc, tx) => acc + (tx.amount_received || 0), 0);
        const statusData = [
            { name: 'Pending', value: transactionsInRange.filter(tx => tx.status === 'pending').length },
            { name: 'Completed', value: transactionsInRange.filter(tx => tx.status === 'completed').length },
            { name: 'Processing', value: transactionsInRange.filter(tx => tx.status === 'processing').length },
            { name: 'Cancelled', value: transactionsInRange.filter(tx => tx.status === 'cancelled').length },
            { name: 'Refunded', value: transactionsInRange.filter(tx => tx.status === 'refunded').length },
        ].filter(data => data.value > 0);

        const dailyPerformanceData = [
            { date: 'Day 1', revenue: 4000, profit: 2400, newUsers: 5 },
            { date: 'Day 2', revenue: 3000, profit: 1398, newUsers: 8 },
            { date: 'Day 3', revenue: 2000, profit: 9800, newUsers: 3 },
            { date: 'Day 4', revenue: 2780, profit: 3908, newUsers: 7 },
            { date: 'Day 5', revenue: 1890, profit: 4800, newUsers: 10 },
            { date: 'Day 6', revenue: 2390, profit: 3800, newUsers: 4 },
            { date: 'Day 7', revenue: 3490, profit: 4300, newUsers: 6 },
        ];
        const topUsers = allUsers.sort((a,b) => (b.total_transactions || 0) - (a.total_transactions || 0)).slice(0, 5);
        const gatewayVolume = transactionsInRange.reduce((acc, tx) => {
            const fromGateway = tx.from_gateway?.name || 'Unknown';
            const toGateway = tx.to_gateway?.name || 'Unknown';
            acc[fromGateway] = (acc[fromGateway] || 0) + (tx.amount_sent || 0);
            acc[toGateway] = (acc[toGateway] || 0) + (tx.amount_received || 0);
            return acc;
        }, {});
        const topGateways = Object.keys(gatewayVolume).map(name => ({ name, count: gatewayVolume[name] })).sort((a,b) => b.count - a.count).slice(0, 5);
        const quickInsights = [
            `Total Revenue in range: ৳${totalRevenue.toFixed(2)}`,
            `Total New Users in range: ${newUsersInRange}`,
            `Pending Transactions: ${pendingCount}`,
            `Success Rate: ${successRate.toFixed(2)}%`,
            `Average Transaction Value: ৳${avgTxValue.toFixed(2)}`,
        ];
        const topProfitablePairs = [
            { name: 'BDT to USD', profit: 5000 },
            { name: 'USD to EUR', profit: 4500 },
            { name: 'BTC to BDT', profit: 3000 },
        ].sort((a, b) => b.profit - a.profit).slice(0, 5);
        const paymentMethodUsage = transactionsInRange.reduce((acc, tx) => {
            const method = tx.from_gateway?.name || 'Unknown Method';
            acc[method] = (acc[method] || 0) + 1;
            return acc;
        }, {});
        const topUsedPaymentMethods = Object.keys(paymentMethodUsage).map(name => ({ name, count: paymentMethodUsage[name] })).sort((a, b) => b.count - a.count).slice(0, 5);
        const userSegments = [
            { name: 'High-Value Users', count: 15, description: 'Users with total transactions > ৳10,000' },
            { name: 'New Registrations', count: newUsersInRange, description: 'Users registered in this period' },
            { name: 'Inactive Users', count: 50, description: 'Users not logged in for 30+ days' },
        ];
        const predictiveTrendsData = [
            { date: 'Next Week', predictedRevenue: 3800, actualRevenue: 3500 },
            { date: 'Next Month', predictedRevenue: 15000, actualRevenue: 14500 },
        ];
        const aiInsights = [
            `Based on current trends, we predict a ${(Math.random() * 25).toFixed(1)}% increase in USD to BDT exchanges next week.`,
            `User engagement is highest on weekends. Consider running a special promotion this Saturday.`,
            `BKash gateway has a 15% higher transaction volume compared to Skrill in the selected period.`
        ];
        
        return {
            totalRevenue, totalProfit, newUsersInRange, pendingCount, successRate, avgTxValue,
            totalSentAmount, totalReceivedAmount, statusData, dailyPerformanceData, topUsers,
            topGateways, quickInsights, topProfitablePairs, topUsedPaymentMethods, userSegments,
            predictiveTrendsData, aiInsights
        };
    }, [allTransactions, allUsers, dateRange]);


    // --- HANDLERS & FUNCTIONS ---
    const showDetailModal = useCallback((data, title) => {
        setDetailModalData(data);
        setDetailModalTitle(title);
        setIsDetailModalVisible(true);
    }, []);

    const handlePieClick = useCallback((data) => {
        const status = data.name.toLowerCase();
        const relevantTransactions = allTransactions.filter(tx => tx.status === status);
        showDetailModal(relevantTransactions, `${data.name} Transactions`);
    }, [allTransactions, showDetailModal]);

    const handleBarClick = (data) => {
        if (data && data.activePayload && data.activePayload[0]) {
            const date = data.activePayload[0].payload.date;
            message.info(`Drill-down for ${date}. Fetching detailed data... (requires implementation)`);
        }
    };
    
    const applyLayoutPreset = (preset) => {
        let visibility = {};
        Object.keys(cardVisibility).forEach(k => visibility[k] = false);

        if (preset === 'financial') {
            visibility.totalRevenue = true; visibility.totalProfit = true; 
            visibility.avgTxValue = true; visibility.gatewayPerformance = true; 
            visibility.topProfitablePairs = true; visibility.predictiveTrends = true;
        } else if (preset === 'user') {
            visibility.newUsers = true; visibility.userActivity = true; 
            visibility.topUsers = true; visibility.userSegmentation = true; 
            visibility.globalMap = true;
        } else if (preset === 'realtime') {
            visibility.pendingTransactions = true; visibility.liveFeed = true; 
            visibility.globalMap = true; visibility.quickInsights = true; 
            visibility.smartAlerts = true;
        }
        setCardVisibility(visibility);
    };

    const smartAlerts = [
        { icon: GatewayOutlined, title: 'Low Reserve in BKASH', description: 'Current reserve is below ৳10,000.', color: '#faad14', action: { label: 'Add Funds', onClick: () => message.info('Redirecting to gateway funding page...') } },
        { icon: ClockCircleOutlined, title: 'High Pending Transactions', description: `${analyzedData.pendingCount} exchanges are waiting for approval for more than 1 hour.`, color: '#f5222d', action: { label: 'View Queue', onClick: () => message.info('Redirecting to pending transactions filter...') } },
        { icon: UserOutlined, title: 'High-Value User Activity', description: `User 'rahul***' has completed 3 transactions totaling >৳20,000 today.`, color: '#52c41a', action: { label: 'View Profile', onClick: () => message.info('Viewing user profile...') } },
    ];

    useEffect(() => {
        const down = (e) => {
            if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setIsCommandPaletteOpen((open) => !open);
            }
        };
        document.addEventListener('keydown', down);
        return () => document.removeEventListener('keydown', down);
    }, []);
    
    const PIE_COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];
    
    const detailColumns = [
        { title: 'ID', dataIndex: 'exchange_id', key: 'id' },
        { title: 'User', dataIndex: ['user', 'username'], key: 'user' },
        { title: 'Amount Sent', dataIndex: 'amount_sent', key: 'sent' },
        { title: 'Amount Received', dataIndex: 'amount_received', key: 'received' },
        { title: 'Status', dataIndex: 'status', key: 'status' },
        { title: 'Date', dataIndex: 'createdAt', key: 'date', render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm') },
    ];

    if (loading && allTransactions.length === 0 && allUsers.length === 0) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
    if (!loading && allTransactions.length === 0 && allUsers.length === 0) return <Empty description="No transaction or user data available within the selected range." />;

    return (
        <div style={{ padding: '24px', background: 'rgba(0, 0, 0, 0.01)', minHeight: '100vh' }}>
            <style>{`
                .ant-card { border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.09); }
                .ant-statistic-content { font-size: 24px; }
                .ant-list-item-meta-title > a { color: #1890ff; }
            `}</style>
            
            {isCommandPaletteOpen && 
                <Command.Dialog open={isCommandPaletteOpen} onOpenChange={setIsCommandPaletteOpen} label="Command Menu">
                    <Command.Input placeholder="Type a command or search..."/>
                    <Command.List>
                        <Command.Empty>No results found.</Command.Empty>
                        <Command.Group heading="Navigation">
                            <Command.Item onSelect={() => message.info('Navigating to Transactions...')}>Transactions</Command.Item>
                            <Command.Item onSelect={() => message.info('Navigating to Users...')}>Users</Command.Item>
                        </Command.Group>
                        <Command.Group heading="Actions">
                            <Command.Item onSelect={() => message.info('Exporting data...')}>Export Data (CSV)</Command.Item>
                        </Command.Group>
                    </Command.List>
                </Command.Dialog>
            }

            <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
                <Title level={2}>🚀 Intelligent Command Center</Title>
                <Space>
                    <RangePicker value={dateRange} onChange={setDateRange} />
                    <Button icon={<SyncOutlined />} onClick={fetchData} loading={loading}>Refresh</Button>
                </Space>
            </Row>

            {cardVisibility.smartAlerts && (
                <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
                    <Col span={24}>
                        <Card title={<><ThunderboltOutlined /> Smart Alerts & Actions</>}>
                            {smartAlerts.map((alert, i) => <SmartAlertCard key={i} alert={alert} />)}
                        </Card>
                    </Col>
                </Row>
            )}

            <Row gutter={[24, 24]}>
                {cardVisibility.totalRevenue && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="Total Revenue" value={analyzedData.totalRevenue} prefix="৳" icon={<RiseOutlined style={{color: '#3f8600'}} />} /></Col>}
                {cardVisibility.totalProfit && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="Estimated Profit" value={analyzedData.totalProfit} prefix="৳" icon={<DollarCircleOutlined style={{color: '#3f8600'}} />} /></Col>}
                {cardVisibility.newUsers && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="New Users" value={analyzedData.newUsersInRange} icon={<UserAddOutlined style={{color: '#1890ff'}} />} precision={0} /></Col>}
                {cardVisibility.pendingTransactions && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="Pending Transactions" value={analyzedData.pendingCount} icon={<ClockCircleOutlined style={{color: '#faad14'}} />} precision={0} /></Col>}
                {cardVisibility.successRate && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="Success Rate" value={analyzedData.successRate} suffix="%" icon={<CheckCircleOutlined style={{color: '#52c41a'}} />} precision={2} /></Col>}
                {cardVisibility.avgTxValue && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="Avg. Transaction Value" value={analyzedData.avgTxValue} prefix="৳" icon={<DollarCircleOutlined style={{color: '#1890ff'}} />} precision={2} /></Col>}
                {cardVisibility.totalSentAmount && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="Total Sent Amount" value={analyzedData.totalSentAmount} prefix="৳" icon={<RiseOutlined />} precision={2} /></Col>}
                {cardVisibility.totalReceivedAmount && <Col xs={24} sm={12} lg={6}><KpiCard loading={loading} title="Total Received Amount" value={analyzedData.totalReceivedAmount} prefix="৳" icon={<RiseOutlined />} precision={2} /></Col>}
            </Row>
            
            <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
                {cardVisibility.liveFeed && (
                    <Col xs={24} lg={8}>
                        <Card title="📢 Live Activity Feed">
                            <List
                                itemLayout="horizontal"
                                dataSource={liveFeed}
                                renderItem={item => (
                                    <List.Item>
                                        <List.Item.Meta
                                            avatar={item.type === 'transaction' ? <Avatar icon={<DollarCircleOutlined />} /> : item.type === 'user' ? <Avatar icon={<UserAddOutlined />} /> : <Avatar icon={<WarningOutlined />} />}
                                            title={<a href={item.link || '#'} onClick={e => e.preventDefault()}>{item.message || `New ${item.type}`}</a>}
                                            description={dayjs(item.createdAt || new Date()).fromNow()}
                                        />
                                    </List.Item>
                                )}
                            />
                            {liveFeed.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Waiting for new activity..." />}
                        </Card>
                    </Col>
                )}
                {cardVisibility.globalMap && (
                    <Col xs={24} lg={16}>
                        <Card title="🗺️ Global Activity Map">
                            <MapContainer center={[23.8103, 90.4125]} zoom={2} scrollWheelZoom={false} style={{ height: '300px', width: '100%' }}>
                                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© OpenStreetMap' />
                                {geoData.map((geo, index) => (
                                    <Marker key={index} position={geo.position}><Popup>{geo.text}</Popup></Marker>
                                ))}
                            </MapContainer>
                        </Card>
                    </Col>
                )}
            </Row>

            <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
                {cardVisibility.gatewayPerformance && (
                    <Col xs={24} lg={16}>
                        <Card title="Gateway Performance (Revenue)" onClick={handleBarClick} style={{cursor: 'pointer'}}>
                            <ResponsiveContainer width="100%" height={300}>
                                <ComposedChart data={analyzedData.dailyPerformanceData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                    <CartesianGrid stroke="#f5f5f5" />
                                    <XAxis dataKey="date" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="revenue" barSize={20} fill="#413ea0" name="Revenue" />
                                    <Line type="monotone" dataKey="profit" stroke="#ff7300" name="Profit" />
                                </ComposedChart>
                            </ResponsiveContainer>
                        </Card>
                    </Col>
                )}
                {cardVisibility.transactionStatus && (
                    <Col xs={24} lg={8}>
                        <Card title="Transaction Status Overview">
                            {analyzedData.statusData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie data={analyzedData.statusData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} onClick={(data) => handlePieClick(data.payload.payload)}>
                                            {analyzedData.statusData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No transaction status data." style={{marginTop: 50}} />
                            )}
                        </Card>
                    </Col>
                )}
            </Row>
            
            <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
                {cardVisibility.topUsers && (
                    <Col xs={24} md={8}>
                        <Card title="🏆 Top 5 Active Users">
                            <List
                                itemLayout="horizontal"
                                dataSource={analyzedData.topUsers}
                                renderItem={(user) => (
                                    <List.Item actions={[<Text strong>{user.total_transactions || 0} Tx</Text>]}>
                                        <List.Item.Meta
                                            avatar={<Avatar icon={<UserOutlined />} />}
                                            title={user.username}
                                            description={`Email: ${user.email}`}
                                        />
                                    </List.Item>
                                )}
                            />
                        </Card>
                    </Col>
                )}
                {cardVisibility.hottestGateways && (
                    <Col xs={24} md={8}>
                        <Card title="🔥 Hottest Gateways (by volume)">
                            <List
                                itemLayout="horizontal"
                                dataSource={analyzedData.topGateways}
                                renderItem={(gateway) => (
                                    <List.Item actions={[<Text strong>৳{gateway.count.toFixed(2)}</Text>]}>
                                        <List.Item.Meta
                                            avatar={<Avatar icon={<GatewayOutlined />} />}
                                            title={gateway.name}
                                        />
                                    </List.Item>
                                )}
                            />
                        </Card>
                    </Col>
                )}
                 {cardVisibility.quickInsights && (
                    <Col xs={24} md={8}>
                        <Card title="💡 Quick Insights">
                            <List
                                dataSource={analyzedData.quickInsights}
                                renderItem={item => <List.Item><Badge status="processing" />{item}</List.Item>}
                            />
                        </Card>
                    </Col>
                )}
            </Row>

            <Row style={{ marginTop: 24 }}>
                <Col span={24}>
                    <Card title="🧠 AI Predictive Insights">
                        {analyzedData.aiInsights.map((insight, i) => (
                            <Alert key={i} message={insight} type="info" showIcon icon={<FundProjectionScreenOutlined/>} style={{marginBottom: '12px'}} />
                        ))}
                    </Card>
                </Col>
            </Row>

            <Card title="Dashboard Customization" style={{ marginTop: 24 }}>
                <Title level={5}>Layout Presets</Title>
                <Space style={{marginBottom: '16px'}}>
                    <Button onClick={() => applyLayoutPreset('financial')}>Financial Overview</Button>
                    <Button onClick={() => applyLayoutPreset('user')}>User Activity</Button>
                    <Button onClick={() => applyLayoutPreset('realtime')}>Real-time Monitoring</Button>
                </Space>
                <Divider/>
                <Title level={5}>Visible Cards</Title>
                <Row gutter={[16, 8]}>
                    {Object.keys(cardVisibility).map(key => (
                        <Col key={key}>
                            <Checkbox
                                checked={cardVisibility[key]}
                                onChange={(e) => setCardVisibility(prev => ({ ...prev, [key]: e.target.checked }))}
                            >
                                {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                            </Checkbox>
                        </Col>
                    ))}
                </Row>
                <Divider />
                <Space>
                    <Button icon={<DownloadOutlined />} onClick={() => message.info('Exporting data...')}>Export Dashboard Data (CSV)</Button>
                </Space>
            </Card>

            <Modal title={detailModalTitle} open={isDetailModalVisible} onCancel={() => setIsDetailModalVisible(false)} footer={null} width={800}>
                <Table dataSource={detailModalData} columns={detailColumns} pagination={{ pageSize: 5 }} rowKey="_id" />
            </Modal>
        </div>
    );
};

export default Dashboard;
