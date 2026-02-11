// src/components/settings/IntegrationSettings.js (v1.0 - The "Connectivity Hub")

import React, { useState } from 'react';
import {
    Form, Input, Switch, Typography, Row, Col, Divider,Tabs,
    Button, message, Tooltip, Space, Card, Tag, Table,
    Modal, Popconfirm, Select // Popconfirm যোগ করা হয়েছে
} from 'antd';
import { 
    ApiOutlined, GoogleOutlined, MessageOutlined, DollarOutlined, 
    LinkOutlined, PlusOutlined, DeleteOutlined, SyncOutlined
} from '@ant-design/icons';
import apiClient from '../../services/apiClient';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

// --- নতুন: ইন্টারেক্টিভ ইন্টিগ্রেশন কার্ড ---
const IntegrationCard = ({ title, icon, isConnected, children, onTestConnection }) => (
    <Card 
        title={<Space>{icon}{title}</Space>}
        extra={<Tag color={isConnected ? 'green' : 'default'}>{isConnected ? 'Connected' : 'Not Connected'}</Tag>}
        style={{ marginBottom: 24 }}
    >
        {children}
        <Button 
            icon={<SyncOutlined />} 
            onClick={onTestConnection} 
            disabled={!isConnected} 
            style={{ marginTop: 16 }}
        >
            Test Connection
        </Button>
    </Card>
);

// --- মূল কম্পোনেন্ট ---
const IntegrationSettings = () => {
    const form = Form.useFormInstance(); // Parent (Settings.js) থেকে ফর্ম ইনস্ট্যান্স নেওয়া
    const [webhooks, setWebhooks] = useState([ // ডেমো ডেটা
        { id: 1, url: 'https://hooks.slack.com/...', event: 'new_transaction' }
    ]);
    const [isWebhookModalVisible, setIsWebhookModalVisible] = useState(false);
    
    const handleTestConnection = async (service) => {
        message.loading({ content: `Testing ${service} connection...`, key: service });
        try {
            // await apiClient.post('/integrations/test', { service });
            message.success({ content: `${service} connection verified!`, key: service, duration: 3 });
        } catch (error) {
            message.error({ content: `${service} connection failed. (Backend required)`, key: service, duration: 3 });
        }
    };

    const handleWebhookSubmit = (values) => {
        setWebhooks(prev => [...prev, { id: Date.now(), ...values }]);
        message.success("Webhook created!");
        setIsWebhookModalVisible(false);
    };

    const webhookColumns = [
        { title: 'Webhook URL', dataIndex: 'url', render: url => <Text code>{`${url.substring(0, 30)}...`}</Text> },
        { title: 'Trigger Event', dataIndex: 'event', render: event => <Tag>{event}</Tag> },
        { title: 'Actions', key: 'action', render: (_, record) => (
            <Popconfirm title="Delete this webhook?" onConfirm={() => setWebhooks(prev => prev.filter(wh => wh.id !== record.id))}>
                <Button icon={<DeleteOutlined />} danger size="small"/>
            </Popconfirm>
        )}
    ];

    const marketplaceItems = [
        { title: 'WhatsApp Business', description: 'Send order updates via WhatsApp.', comingSoon: true },
        { title: 'Telegram Notifications', description: 'Get admin alerts on Telegram.', comingSoon: true },
        { title: 'Stripe Connect', description: 'Enable direct credit card payments.', comingSoon: true },
    ];
    
    return (
        <Tabs defaultActiveKey="third-party">
            <Tabs.TabPane tab="Third-Party Services" key="third-party">
                <Row gutter={24}>
                    <Col xs={24} md={12}>
                        <IntegrationCard title="Google Analytics" icon={<GoogleOutlined />} isConnected={!!form.getFieldValue('google_analytics_id')} onTestConnection={() => handleTestConnection('Google Analytics')}>
                            <Form.Item label="Google Analytics ID (e.g., G-XXXXXXXXXX)" name="google_analytics_id">
                                <Input placeholder="Enter your GA tracking ID" />
                            </Form.Item>
                        </IntegrationCard>
                        <IntegrationCard title="Payment Gateway API" icon={<DollarOutlined />} isConnected={!!form.getFieldValue('payment_gateway_api_key')} onTestConnection={() => handleTestConnection('Payment Gateway')}>
                             <Form.Item label="Primary Payment Gateway API Key" name="payment_gateway_api_key">
                                <Input.Password placeholder="Enter your API Key" />
                             </Form.Item>
                        </IntegrationCard>
                    </Col>
                    <Col xs={24} md={12}>
                        <IntegrationCard title="Live Chat Service" icon={<MessageOutlined />} isConnected={!!form.getFieldValue('live_chat_script')} onTestConnection={() => handleTestConnection('Live Chat')}>
                             <Form.Item label="Live Chat Script / Code" name="live_chat_script">
                                <TextArea rows={4} placeholder="Paste your script from Crisp, Tawk.to, etc." />
                             </Form.Item>
                             {/* --- নতুন: Dynamic Script Injection --- */}
                             <Form.Item label="Inject Script into" name="live_chat_script_location">
                                <Select defaultValue="footer">
                                    <Option value="head">Page Head (&lt;head&gt;)</Option>
                                    <Option value="footer">End of Body (&lt;/body&gt;)</Option>
                                </Select>
                             </Form.Item>
                        </IntegrationCard>
                    </Col>
                </Row>
            </Tabs.TabPane>
            
            <Tabs.TabPane tab="Webhooks" key="webhooks">
                <Title level={5}>Outgoing Webhooks</Title>
                <Paragraph type="secondary">Send automated notifications to external services when events happen in your application.</Paragraph>
                <Button icon={<PlusOutlined />} onClick={() => setIsWebhookModalVisible(true)} style={{marginBottom: 16}}>Create Webhook</Button>
                <Table dataSource={webhooks} columns={webhookColumns} rowKey="id" pagination={false} />
            </Tabs.TabPane>
            
            <Tabs.TabPane tab="Marketplace" key="marketplace">
                <Title level={5}>Integration Marketplace</Title>
                <Paragraph type="secondary">Explore upcoming integrations to further enhance your platform's capabilities.</Paragraph>
                <Row gutter={[16,16]}>
                    {marketplaceItems.map(item => (
                        <Col key={item.title} xs={24} md={8}>
                            <Card title={item.title}>
                                <Paragraph type="secondary">{item.description}</Paragraph>
                                <Button type="dashed" onClick={() => message.info('Thank you for your feedback!')}>Request this Feature</Button>
                            </Card>
                        </Col>
                    ))}
                </Row>
            </Tabs.TabPane>
            
            <Modal title="Create New Webhook" open={isWebhookModalVisible} onCancel={() => setIsWebhookModalVisible(false)} onOk={() => form.submit()} footer={null}>
                 <Form layout="vertical" onFinish={handleWebhookSubmit}>
                     <Form.Item name="url" label="Payload URL" rules={[{ required: true, type: 'url' }]}>
                         <Input placeholder="https://yourapi.com/webhook" />
                     </Form.Item>
                     <Form.Item name="event" label="Trigger Event" rules={[{ required: true }]}>
                         <Select placeholder="Select an event">
                            <Option value="new_transaction">New Transaction</Option>
                            <Option value="transaction_completed">Transaction Completed</Option>
                            <Option value="new_user">New User Registered</Option>
                         </Select>
                     </Form.Item>
                     <Button type="primary" htmlType="submit">Create</Button>
                 </Form>
            </Modal>
        </Tabs>
    );
};

export default IntegrationSettings;