// src/components/settings/SystemToolsSettings.js (v1.0 - The "Maintenance & Recovery Suite")

import React, { useState, useEffect } from 'react';
import {
    Form, Typography, Row, Col, Divider,
    Button, message, Tooltip, Space, Card,Tabs,
    List, Tag, Empty, Progress, Popconfirm,
    Alert // Alert যোগ করা হয়েছে
} from 'antd';
import { 
    DatabaseOutlined, SyncOutlined, HddOutlined, CloudDownloadOutlined, 
    HistoryOutlined, CodeOutlined, BugOutlined, CheckCircleOutlined,
    CloseCircleOutlined
} from '@ant-design/icons';
import apiClient from '../../services/apiClient';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;

// --- ডেমো ডেটা এবং ফাংশন ---
const DUMMY_BACKUPS = [
    { id: 3, date: dayjs().subtract(1, 'day'), size: '15.2 MB', status: 'Success' },
    { id: 2, date: dayjs().subtract(2, 'day'), size: '15.1 MB', status: 'Success' },
    { id: 1, date: dayjs().subtract(3, 'day'), size: '14.8 MB', status: 'Failed' },
];

const DUMMY_ERRORS = [
    { id: 1, code: 500, message: 'API Route /api/transactions failed: Database connection lost.', timestamp: new Date() },
    { id: 2, code: 401, message: 'Authentication Error: Invalid token provided for user.', timestamp: new Date() },
];


const SystemToolsSettings = () => {
    const form = Form.useFormInstance(); // Parent (Settings.js) থেকে ফর্ম ইনস্ট্যান্স নেওয়া
    const [healthStatus, setHealthStatus] = useState({ db: 'checking', api: 'checking', cache: 'checking' });
    const [loadingHealth, setLoadingHealth] = useState(false);
    
    const runHealthCheck = async () => {
        setLoadingHealth(true);
        try {
            // const response = await apiClient.get('/system/health');
            // setHealthStatus(response.data);
            // ডেমো হিসেবে আমরা র‍্যান্ডম স্ট্যাটাস সেট করব
            setTimeout(() => {
                setHealthStatus({
                    db: Math.random() > 0.1 ? 'healthy' : 'error',
                    api: Math.random() > 0.1 ? 'healthy' : 'degraded',
                    cache: 'healthy'
                });
                message.success('System health check complete!');
            }, 1500);
        } catch (e) {
            message.error('Failed to run health check. (Backend required)');
        } finally {
            // setTimeout-এর কারণে, এখানে setLoading(false) করলে হবে না
        }
        setTimeout(() => setLoadingHealth(false), 1500);
    };
    
    // --- নতুন হ্যান্ডলার ---
    const handleAction = async (action, successMsg, errorMsg) => {
        message.loading({ content: 'Processing...', key: 'sysAction' });
        try {
            // await apiClient.post(`/system/${action}`);
            message.success({ content: successMsg, key: 'sysAction', duration: 3 });
        } catch (e) {
            message.error({ content: `${errorMsg} (Backend required)`, key: 'sysAction', duration: 3 });
        }
    };

    return (
        <Row gutter={24}>
            <Col xs={24} lg={16}>
                 <Card title={<Space><DatabaseOutlined />System Utilities & Maintenance</Space>} bordered={false} style={{ boxShadow: 'none' }}>
                    <Tabs defaultActiveKey="health">
                        <Tabs.TabPane tab="System Health" key="health">
                            {/* --- নতুন: "One-Click System Health Check" --- */}
                             <Button onClick={runHealthCheck} loading={loadingHealth} icon={<SyncOutlined />}>Run Health Check</Button>
                             <List itemLayout="horizontal" style={{ marginTop: 24 }}>
                                 <List.Item>
                                     <List.Item.Meta avatar={healthStatus.db === 'healthy' ? <CheckCircleOutlined style={{color: 'green', fontSize: 24}}/> : <CloseCircleOutlined style={{color: 'red', fontSize: 24}}/>} title="Database Connection" description="Status of MongoDB connection." />
                                     <Tag color={healthStatus.db === 'healthy' ? 'success' : 'error'}>{healthStatus.db.toUpperCase()}</Tag>
                                 </List.Item>
                                 <List.Item>
                                     <List.Item.Meta avatar={healthStatus.api === 'healthy' ? <CheckCircleOutlined style={{color: 'green', fontSize: 24}}/> : <CloseCircleOutlined style={{color: 'red', fontSize: 24}}/>} title="API Responsiveness" description="Average API response time." />
                                      <Tag color={healthStatus.api === 'healthy' ? 'success' : 'warning'}>{healthStatus.api.toUpperCase()}</Tag>
                                 </List.Item>
                                 <List.Item>
                                     <List.Item.Meta avatar={<CheckCircleOutlined style={{color: 'green', fontSize: 24}}/>} title="Cache Status" description="Integrity of application cache." />
                                     <Tag color="success">HEALTHY</Tag>
                                 </List.Item>
                             </List>
                        </Tabs.TabPane>

                         <Tabs.TabPane tab="Backups & Restore" key="backups">
                             {/* --- নতুন: Intelligent Backup & Restore --- */}
                             <Title level={5}>Recent Backups</Title>
                             <List
                                dataSource={DUMMY_BACKUPS}
                                renderItem={item => (
                                    <List.Item
                                        actions={[
                                            <Button icon={<CloudDownloadOutlined />} />,
                                            <Popconfirm title="Overwrite all current data?" onConfirm={() => handleAction('restore-backup', 'Database restore initiated!', 'Restore failed.')}><Button danger>Restore</Button></Popconfirm>
                                        ]}
                                    >
                                        <List.Item.Meta
                                            avatar={<HddOutlined />}
                                            title={`Backup - ${dayjs(item.date).format('YYYY-MM-DD HH:mm')}`}
                                            description={`Size: ${item.size}`}
                                        />
                                        <Tag color={item.status === 'Success' ? 'success' : 'error'}>{item.status}</Tag>
                                    </List.Item>
                                )}
                             />
                              <Button type="primary" style={{ marginTop: 16 }} onClick={() => handleAction('create-backup', 'Manual backup created!', 'Backup failed.')}>Create Manual Backup</Button>
                         </Tabs.TabPane>
                         
                         <Tabs.TabPane tab="Cache Management" key="cache">
                             {/* --- নতুন: System & Cache Purge Controls --- */}
                              <Title level={5}>Cache Controls</Title>
                              <Paragraph type="secondary">Clearing caches can resolve visual glitches or data inconsistencies after an update.</Paragraph>
                              <Space direction="vertical">
                                 <Button onClick={() => handleAction('purge-app-cache', 'Application cache cleared!', 'Failed to clear cache.')}>Clear Application Cache</Button>
                                 <Button onClick={() => handleAction('purge-image-cache', 'Image cache cleared!', 'Failed to clear cache.')}>Clear Image Transformation Cache</Button>
                              </Space>
                         </Tabs.TabPane>
                    </Tabs>
                 </Card>
            </Col>

            <Col xs={24} lg={8}>
                 {/* --- নতুন: Error Log Viewer --- */}
                <Card title={<Space><BugOutlined />Recent System Errors</Space>}>
                    <List
                        dataSource={DUMMY_ERRORS}
                        renderItem={item => (
                            <List.Item>
                                <List.Item.Meta
                                     title={<Text type={item.code === 500 ? 'danger' : 'warning'}>{`Error ${item.code}`}</Text>}
                                     description={item.message}
                                />
                            </List.Item>
                        )}
                        locale={{emptyText: "No errors logged in the last 24 hours. System is stable."}}
                    />
                     <Alert message="DEMO: This requires a backend logging system and an API to fetch recent critical errors." type="info" showIcon style={{marginTop: 16}} />
                </Card>
            </Col>
        </Row>
    );
};

export default SystemToolsSettings;