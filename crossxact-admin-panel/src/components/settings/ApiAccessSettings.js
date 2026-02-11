// src/components/settings/ApiAccessSettings.js (v1.0 - The "Developer Gateway")

import React, { useState, useEffect, useMemo } from 'react';
import {
    Form, Input, Switch, Typography, Row, Col, Divider,
    Button, message, Tooltip, Space, Card, Tag, Table,
    Modal, Popconfirm, Select, List, Statistic, Tabs, Alert
} from 'antd';
import { 
    ApiOutlined, BarChartOutlined, CodeOutlined, KeyOutlined,
    PlusOutlined, DeleteOutlined, CopyOutlined, EyeOutlined
} from '@ant-design/icons';
import apiClient from '../../services/apiClient';

import dayjs from 'dayjs';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

// --- ডেমো ডেটা ---
const DUMMY_API_KEYS = [
    { id: '1', key: 'sk_live_abcdef123...', scopes: ['transactions:read', 'gateways:read'], lastUsed: '2 hours ago', ip: '103.22.41.18' },
    { id: '2', key: 'sk_live_ghijkl456...', scopes: ['transactions:read', 'transactions:write'], lastUsed: '5 days ago', ip: '212.102.39.27' },
];
const DUMMY_API_LOGS = [
    { status: 200, method: 'GET', path: '/api/transactions/public/latest', time: '55ms' },
    { status: 401, method: 'POST', path: '/api/transactions', time: '12ms' },
];
const DUMMY_API_STATS_CHART = [
    { name: '12 AM', requests: 400 }, { name: '4 AM', requests: 700 }, { name: '8 AM', requests: 1200 },
    { name: '12 PM', requests: 900 }, { name: '4 PM', requests: 1500 }, { name: '8 PM', requests: 1100 },
];

const ApiAccessSettings = () => {
    const form = Form.useFormInstance();
    const [apiKeys, setApiKeys] = useState(DUMMY_API_KEYS);
    const [isKeyModalVisible, setIsKeyModalVisible] = useState(false);

    // API কী তৈরি করার হ্যান্ডলার (ডেমো)
    const handleCreateKey = (values) => {
        const newKey = {
            id: Date.now().toString(),
            key: `sk_test_${Math.random().toString(36).substr(2, 16)}`,
            ...values,
            lastUsed: 'Never',
            ip: 'N/A'
        };
        setApiKeys(prev => [...prev, newKey]);
        Modal.success({
            title: 'API Key Generated Successfully!',
            content: `Your new key is: ${newKey.key}. Please save it now, you won't be able to see it again.`
        });
        setIsKeyModalVisible(false);
    };

    return (
        <Tabs defaultActiveKey="dashboard">
            <Tabs.TabPane tab="API Dashboard" key="dashboard">
                {/* --- নতুন: Interactive API Dashboard --- */}
                <Row gutter={[16, 16]} style={{marginBottom: 24}}>
                    <Col span={6}><Statistic title="API Requests (24h)" value={15234} /></Col>
                    <Col span={6}><Statistic title="Avg. Response Time" value={85} suffix="ms" /></Col>
                    <Col span={6}><Statistic title="Error Rate" value={0.2} suffix="%" /></Col>
                    <Col span={6}><Statistic title="Most Used Endpoint" value="/transactions/public/latest" valueStyle={{fontSize: 14}} /></Col>
                </Row>
                <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={DUMMY_API_STATS_CHART}><XAxis dataKey="name" /><YAxis /><RechartsTooltip /><Line type="monotone" dataKey="requests" stroke="#8884d8" /></LineChart>
                </ResponsiveContainer>
            </Tabs.TabPane>

            <Tabs.TabPane tab="API Key Management" key="keys">
                {/* --- নতুন: "Scoped" API Key Management --- */}
                <Paragraph type="secondary">Create and manage API keys to grant scoped access to your application.</Paragraph>
                <Button icon={<PlusOutlined />} onClick={() => setIsKeyModalVisible(true)} style={{marginBottom: 16}}>Create New API Key</Button>
                <Table 
                    dataSource={apiKeys} 
                    rowKey="id"
                    columns={[
                        { title: 'API Key', dataIndex: 'key' },
                        { title: 'Scopes', dataIndex: 'scopes', render: sc => <>{sc.map(s => <Tag key={s}>{s}</Tag>)}</> },
                        { title: 'Last Used', dataIndex: 'lastUsed' },
                        { title: 'Last IP', dataIndex: 'ip' },
                        { title: 'Actions', render: (_, rec) => <Popconfirm title="Revoke this key?"><Button size="small" danger>Revoke</Button></Popconfirm>}
                    ]}
                />
                 <Modal title="Create API Key" open={isKeyModalVisible} onCancel={() => setIsKeyModalVisible(false)} footer={null}>
                      <Form layout="vertical" onFinish={handleCreateKey}>
                         <Form.Item name="name" label="Key Name" rules={[{ required: true }]}><Input placeholder="e.g., Mobile App Key"/></Form.Item>
                         <Form.Item name="scopes" label="Permissions (Scopes)" rules={[{ required: true }]}>
                            <Select mode="multiple" placeholder="Select permissions">
                                 <Option value="transactions:read">Read Transactions</Option>
                                 <Option value="transactions:write">Create Transactions</Option>
                                 <Option value="gateways:read">Read Gateways</Option>
                            </Select>
                         </Form.Item>
                         <Button type="primary" htmlType="submit">Generate Key</Button>
                      </Form>
                 </Modal>
            </Tabs.TabPane>
            
            <Tabs.TabPane tab="Live API Log" key="logs">
                 {/* --- নতুন: Live API Log Viewer --- */}
                 <div style={{background: '#000', color: '#0f0', fontFamily: 'monospace', padding: '16px', borderRadius: '8px', height: '300px', overflowY: 'auto'}}>
                    {DUMMY_API_LOGS.map((log, i) => <div key={i}>{`[${dayjs().format('LTS')}] ${log.method} ${log.path} - ${log.status} (${log.time})`}</div>)}
                 </div>
            </Tabs.TabPane>
            
            <Tabs.TabPane tab="API Documentation" key="docs">
                {/* --- নতুন: Automated API Documentation --- */}
                <Paragraph>Your interactive API documentation, powered by Swagger/OpenAPI.</Paragraph>
                <iframe src="https://petstore.swagger.io/" width="100%" height="500px" style={{border: '1px solid #eee', borderRadius: '8px'}} title="Swagger Docs" />
                <Alert message="DEMO: This requires backend setup with `swagger-ui-express`." type="info" showIcon style={{marginTop: 16}} />
            </Tabs.TabPane>
        </Tabs>
    );
};

export default ApiAccessSettings;