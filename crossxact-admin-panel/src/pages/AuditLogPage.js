// src/pages/AuditLogPage.js (v3.1 - The "Chronicle Vault" - Patched)

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { 
    Space, Tabs, Table, Spin, Typography, message, Tag, Tooltip, Row, Col, Card, DatePicker, 
    Select, Input, Button, Drawer, Timeline, Avatar, List, Descriptions, Empty
} from 'antd';
import { 
    FileSearchOutlined, UserOutlined, SearchOutlined, FilterOutlined, SafetyOutlined, 
    BellOutlined, PlaySquareOutlined, EyeOutlined 
} from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import * as AuditService from '../services/auditService';
import dayjs from 'dayjs';
import "react-diff-view/style/index.css";
import { Diff } from 'react-diff-view';

const { Title, Text, Paragraph } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;
const { TabPane } = Tabs;

const AuditLogPage = () => {
    // --- STATE MANAGEMENT ---
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 15, total: 0 });
    const [filters, setFilters] = useState({
        adminId: null,
        actionType: null,
        targetId: '',
        dateRange: null,
    });
    const [admins, setAdmins] = useState([]);
    const [actionTypes, setActionTypes] = useState([]);
    
    // --- নতুন স্টেট ---
    const [viewMode, setViewMode] = useState('table'); // 'table' or 'timeline'
    const [isInspectorVisible, setIsInspectorVisible] = useState(false);
    const [selectedLog, setSelectedLog] = useState(null);
    const [inspectorLoading, setInspectorLoading] = useState(false);
    
    // --- DATA FETCHING & UTILITIES ---
    const fetchDropdownData = useCallback(async () => {
        try {
            const [adminsRes, actionsRes] = await Promise.all([
                AuditService.getAdmins(),
                AuditService.getActionTypes()
            ]);
            setAdmins(adminsRes.data);
            setActionTypes(actionsRes.data);
        } catch (error) {
            message.error('Failed to load filter options.');
        }
    }, []);

    const fetchLogs = useCallback((page, size, currentFilters) => {
        setLoading(true);
        const params = {
            page,
            limit: size,
            adminId: currentFilters.adminId,
            actionType: currentFilters.actionType,
            targetId: currentFilters.targetId,
            startDate: currentFilters.dateRange ? currentFilters.dateRange[0].format('YYYY-MM-DD') : undefined,
            endDate: currentFilters.dateRange ? currentFilters.dateRange[1].format('YYYY-MM-DD') : undefined,
        };
        AuditService.getAuditLogs(params)
            .then(response => {
                setLogs(response.data.logs);
                setPagination({
                    current: response.data.currentPage,
                    pageSize: size,
                    total: response.data.totalLogs,
                });
            })
            .catch(() => message.error('Failed to fetch audit logs.'))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        fetchDropdownData();
    }, [fetchDropdownData]);

    useEffect(() => {
        fetchLogs(pagination.current, pagination.pageSize, filters);
    }, [pagination.current, pagination.pageSize, filters, fetchLogs]);

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };
    
    const resetFilters = () => {
        setFilters({ adminId: null, actionType: null, targetId: '', dateRange: null });
    };

    const handleTableChange = (newPagination) => {
        setPagination(prev => ({ ...prev, current: newPagination.current, pageSize: newPagination.pageSize }));
    };

    // --- Inspector Panel Logic ---
    const showInspector = async (log) => {
        setSelectedLog(log);
        setIsInspectorVisible(true);
        setInspectorLoading(true);
        try {
            // ডেমো: বাস্তবে এখানে API কল করে Before/After ডেটা আনা হবে
            if (log.actionType.includes('UPDATE') && log.target?.snapshot) {
                const demoBefore = { ...log.target.snapshot, reserve: (log.target.snapshot.reserve || 0) - 1000 };
                const demoAfter = log.target.snapshot;
                setSelectedLog(prev => ({ ...prev, diff: { oldValue: JSON.stringify(demoBefore, null, 2), newValue: JSON.stringify(demoAfter, null, 2) } }));
            }
        } finally {
            setInspectorLoading(false);
        }
    };

    // --- DATA ANALYSIS & DEMO DATA ---
    const chartData = useMemo(() => {
        const counts = logs.reduce((acc, log) => {
            const safeActionType = typeof log.actionType === 'string' ? log.actionType : 'Unknown_Action_Type';
            const action = safeActionType.replace(/_/g, ' ');
            acc[action] = (acc[action] || 0) + 1;
            return acc;
        }, {});
        return Object.entries(counts).map(([name, count]) => ({ name, count }));
    }, [logs]);

    const aiInsights = [
        { text: "Unusual Activity: Gateway 'Skrill' reserve was updated 5 times in the last hour by 'Super Admin'.", level: 'warning' },
        { text: "Security Alert: Multiple failed login attempts detected for user 'rahul' from a new IP range.", level: 'error' },
        { text: "Observation: Most 'DELETE' actions are performed on weekends.", level: 'info' }
    ];
    
    // --- TABLE COLUMNS ---
    const columns = [
        {
            title: 'Time',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (date, record) => <a onClick={() => showInspector(record)}>{dayjs(date).format('DD MMM YYYY, h:mm A')}</a>,
            width: 220,
        },
        {
            title: 'Admin',
            dataIndex: 'adminId',
            key: 'adminUsername',
            render: (admin) => admin ? <><UserOutlined style={{marginRight: '8px'}}/>{admin.username}</> : 'N/A',
        },
        {
            title: 'Action',
            dataIndex: 'actionType',
            key: 'actionType',
            render: (action) => {
                const safeAction = typeof action === 'string' ? action : 'Unknown Action Type';
                const colorMap = { 'DELETE': 'volcano', 'UPDATE': 'geekblue', 'CREATE': 'green', 'RESET': 'orange' };
                const key = Object.keys(colorMap).find(k => safeAction.includes(k));
                return <Tag color={colorMap[key] || 'default'}>{safeAction.replace(/_/g, ' ')}</Tag>;
            }
        },
        {
            title: 'Details',
            dataIndex: 'details',
            key: 'details',
        },
        {
            title: 'Target ID',
            dataIndex: 'target',
            key: 'target',
            render: (target) => target ? <Tooltip title={`${target.type}: ${target.displayName || ''}`}>{target.id}</Tooltip> : 'N/A',
        },
        {
            title: 'IP Address',
            dataIndex: 'ipAddress',
            key: 'ipAddress',
        },
        {
            title: 'Actions',
            key: 'action',
            render: (text, record) => (
                <Space>
                    <Tooltip title="View Details in Inspector"><Button size="small" icon={<EyeOutlined />} onClick={() => showInspector(record)}/></Tooltip>
                    <Tooltip title="Watch Session Replay (Demo)"><Button size="small" icon={<PlaySquareOutlined />} onClick={() => message.info("Feature Coming Soon: Integrated session replay.")}/></Tooltip>
                </Space>
            )
        },
    ];

    return (
        <Spin spinning={loading} size="large">
            <Title level={2}><SafetyOutlined /> Security Chronicle Vault</Title>
            <Text type="secondary">An immutable log of all critical actions performed by administrators.</Text>
            
            <Card title="AI-Powered Pattern Recognition" style={{ marginTop: 24 }}>
                <List
                    itemLayout="horizontal"
                    dataSource={aiInsights}
                    renderItem={item => (
                        <List.Item>
                            <List.Item.Meta
                                avatar={<Avatar icon={<BellOutlined />} style={{ backgroundColor: item.level === 'error' ? '#f5222d' : item.level === 'warning' ? '#faad14' : '#1890ff' }}/>}
                                title={item.text}
                                description={`Severity Level: ${item.level.toUpperCase()}`}
                            />
                        </List.Item>
                    )}
                />
            </Card>

            <Card title="Filter & Search Logs" style={{ marginTop: 24 }}>
                <Row gutter={[16, 16]} justify="space-between" align="middle">
                    <Col xs={24} md={18}>
                        <Row gutter={[16, 16]}>
                            <Col xs={24} sm={12} md={6}><Select placeholder="Filter by Admin" allowClear style={{ width: '100%' }} value={filters.adminId} onChange={(value) => handleFilterChange('adminId', value)}>{admins.map(admin => <Option key={admin.id} value={admin.id}>{admin.username}</Option>)}</Select></Col>
                            <Col xs={24} sm={12} md={6}><Select placeholder="Filter by Action Type" allowClear style={{ width: '100%' }} value={filters.actionType} onChange={(value) => handleFilterChange('actionType', value)}>{actionTypes.map(type => <Option key={type} value={type}>{type.replace(/_/g, ' ')}</Option>)}</Select></Col>
                            <Col xs={24} sm={12} md={6}><Input placeholder="Search by Target ID" value={filters.targetId} onChange={(e) => handleFilterChange('targetId', e.target.value)} suffix={<SearchOutlined />} /></Col>
                            <Col xs={24} sm={12} md={6}><RangePicker style={{ width: '100%' }} value={filters.dateRange} onChange={(dates) => handleFilterChange('dateRange', dates)} /></Col>
                        </Row>
                    </Col>
                    <Col>
                        <Space>
                           <Button icon={<FilterOutlined />} onClick={resetFilters}>Reset</Button>
                        </Space>
                    </Col>
                </Row>
            </Card>

            <div style={{ marginTop: 24, textAlign: 'center' }}>
                <Button.Group>
                    <Button type={viewMode === 'table' ? 'primary' : 'default'} onClick={() => setViewMode('table')}>Table View</Button>
                    <Button type={viewMode === 'timeline' ? 'primary' : 'default'} onClick={() => setViewMode('timeline')}>Timeline View</Button>
                </Button.Group>
            </div>

            {viewMode === 'table' ? (
                <Table
                    style={{ marginTop: 24 }}
                    dataSource={logs}
                    columns={columns}
                    rowKey="_id"
                    pagination={pagination}
                    onChange={handleTableChange}
                    loading={loading}
                    scroll={{ x: 'max-content' }}
                />
            ) : (
                <Timeline mode="alternate" style={{ marginTop: 24 }}>
                    {logs.map(log => (
                        <Timeline.Item key={log._id} label={dayjs(log.createdAt).format('DD MMM, h:mm A')} dot={<Avatar src={log.adminId?.profile_picture} icon={<UserOutlined/>}/>}>
                            <Title level={5}>{typeof log.actionType === 'string' ? log.actionType.replace(/_/g, ' ') : 'Unknown Action Type'}</Title>
                            <Paragraph type="secondary">{log.details}</Paragraph>
                            <Button size="small" onClick={() => showInspector(log)}>Inspect</Button>
                        </Timeline.Item>
                    ))}
                </Timeline>
            )}

            <Drawer title="Log Inspector" placement="right" width={600} onClose={() => setIsInspectorVisible(false)} open={isInspectorVisible}>
                <Spin spinning={inspectorLoading}>
                    {selectedLog && (
                        <Tabs defaultActiveKey="1">
                            <TabPane tab="Details" key="1">
                                <Descriptions bordered column={1}>
                                    <Descriptions.Item label="Timestamp">{dayjs(selectedLog.createdAt).format('DD MMM YYYY, h:mm:ss A')}</Descriptions.Item>
                                    <Descriptions.Item label="Admin">{selectedLog.adminId?.username || 'N/A'}</Descriptions.Item>
                                    <Descriptions.Item label="Action">{selectedLog.actionType}</Descriptions.Item>
                                    <Descriptions.Item label="Details">{selectedLog.details}</Descriptions.Item>
                                    <Descriptions.Item label="Target Type">{selectedLog.target?.type || 'N/A'}</Descriptions.Item>
                                    <Descriptions.Item label="Target ID">{selectedLog.target?.id || 'N/A'}</Descriptions.Item>
                                    <Descriptions.Item label="IP Address">{selectedLog.ipAddress}</Descriptions.Item>
                                </Descriptions>
                            </TabPane>
                            <TabPane tab="Before / After" key="2">
                                {selectedLog.diff ? (
                                    <Diff oldValue={selectedLog.diff.oldValue} newValue={selectedLog.diff.newValue} splitView={true} />
                                ) : <Empty description="No changes to compare for this action type." />}
                            </TabPane>
                        </Tabs>
                    )}
                </Spin>
            </Drawer>
        </Spin>
    );
};

export default AuditLogPage;