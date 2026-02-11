import React, { useState } from 'react';
import {
    Form, Input, Switch, Typography, Row, Col, Divider,
    Button, message, Space, Card, InputNumber,
    Table, Select, Tag, Tabs, Alert
} from 'antd';
import {
    MailOutlined, MessageOutlined, BellOutlined,
    SendOutlined, HistoryOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
dayjs.extend(relativeTime);

const { Title, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

const NOTIFICATION_EVENTS = [
    { key: 'user_registration', label: 'New User Registration' },
    { key: 'transaction_completed', label: 'Transaction Completed' },
    { key: 'transaction_cancelled', label: 'Transaction Cancelled' },
    { key: 'password_reset', label: 'Password Reset Request' }
];

const DUMMY_LOGS = [
    { _id: '1', event: 'user_registration', channel: 'Email', recipient: 'rahul@example.com', status: 'Sent', timestamp: new Date() },
    { _id: '2', event: 'transaction_completed', channel: 'SMS', recipient: '+88017...', status: 'Failed', timestamp: new Date() },
];

const NotificationSettings = () => {
    const form = Form.useFormInstance();

    const [selectedTemplate, setSelectedTemplate] = useState('user_registration');
    const [templateBody, setTemplateBody] = useState('Hello {{USERNAME}}, welcome to our platform!');

    const handleTestSend = async (channel) => {
        const recipient = channel === 'email' ? 'test@example.com' : '+8801234567890';
        message.loading({ content: `Sending test ${channel}...`, key: 'testSend' });
        try {
            // await apiClient.post('/notifications/send-test', { channel, recipient });
            message.success({ content: `Test ${channel} sent successfully to ${recipient}!`, key: 'testSend', duration: 4 });
        } catch (e) {
            message.error({ content: `Failed to send test ${channel}. (Backend required)`, key: 'testSend', duration: 4 });
        }
    };

    const handleTemplateChange = (key) => {
        setSelectedTemplate(key);
        const templates = {
            'user_registration': 'Hello {{USERNAME}}, thank you for joining!',
            'transaction_completed': 'Your exchange of {{AMOUNT}} {{FROM_CURRENCY}} is complete.',
            'password_reset': 'Your password has been reset successfully. If you did not request this, please contact support.',
            'transaction_cancelled': 'Your transaction {{TRANSACTION_ID}} has been cancelled.'
        };
        setTemplateBody(templates[key] || '');
    };

    const notificationMatrixColumns = [
        { title: 'Event', dataIndex: 'label', key: 'label' },
        {
            title: 'Email',
            dataIndex: 'email',
            key: 'email',
            render: (_, record) => (
                <Form.Item name={['notification_matrix', record.key, 'email']} valuePropName="checked" noStyle>
                    <Switch />
                </Form.Item>
            )
        },
        {
            title: 'SMS',
            dataIndex: 'sms',
            key: 'sms',
            render: (_, record) => (
                <Form.Item name={['notification_matrix', record.key, 'sms']} valuePropName="checked" noStyle>
                    <Switch />
                </Form.Item>
            )
        },
        {
            title: 'Push',
            dataIndex: 'push',
            key: 'push',
            render: (_, record) => (
                <Form.Item name={['notification_matrix', record.key, 'push']} valuePropName="checked" noStyle>
                    <Switch disabled />
                </Form.Item>
            )
        },
    ];

    return (
        <Card title={<Space><BellOutlined />Notifications & Messaging</Space>} bordered={false} style={{ boxShadow: 'none' }}>
            <Tabs defaultActiveKey="matrix">
                <Tabs.TabPane tab="Notification Matrix" key="matrix">
                    <Title level={5}>Event-Driven Notifications</Title>
                    <Paragraph type="secondary">
                        Enable or disable notifications for specific system events across different channels.
                    </Paragraph>
                    <Table
                        dataSource={NOTIFICATION_EVENTS}
                        columns={notificationMatrixColumns}
                        pagination={false}
                        rowKey="key"
                    />
                </Tabs.TabPane>
                <Tabs.TabPane tab="Template Editor" key="templates">
                    <Title level={5}>In-App Template Editor</Title>
                    <Paragraph type="secondary">
                        Edit the content of your Email & SMS notifications. Use placeholders like {'{{USERNAME}}'} or {'{{AMOUNT}}'} to include dynamic data.
                    </Paragraph>
                    <Select value={selectedTemplate} onChange={handleTemplateChange} style={{ width: 300, marginBottom: 16 }}>
                        {NOTIFICATION_EVENTS.map(event => <Option key={event.key} value={event.key}>{event.label}</Option>)}
                    </Select>
                    <TextArea rows={8} value={templateBody} onChange={e => setTemplateBody(e.target.value)} />
                    <Button type="primary" style={{ marginTop: 16 }} onClick={() => message.success('DEMO: Template saved!')}>Save Template</Button>
                </Tabs.TabPane>
                <Tabs.TabPane tab="Gateways & Logs" key="gateways">
                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Title level={5}><MailOutlined /> SMTP Settings (for Email)</Title>
                            <Form.Item name="smtp_host" label="SMTP Host"><Input /></Form.Item>
                            <Form.Item name="smtp_port" label="SMTP Port"><InputNumber /></Form.Item>
                            <Form.Item name="smtp_user" label="SMTP Username"><Input /></Form.Item>
                            <Form.Item name="smtp_pass" label="SMTP Password"><Input.Password /></Form.Item>
                            <Form.Item name="enable_email_notifications" valuePropName="checked"><Switch /> Enable Email Notifications</Form.Item>
                            <Button icon={<SendOutlined />} onClick={() => handleTestSend('email')}>Send Test Email</Button>
                        </Col>
                        <Col xs={24} md={12}>
                            <Title level={5}><MessageOutlined /> SMS Gateway</Title>
                            <Form.Item name="sms_gateway_api_key" label="SMS API Key"><Input.Password /></Form.Item>
                            <Form.Item name="sms_gateway_sender_id" label="Sender ID"><Input /></Form.Item>
                            <Form.Item name="enable_sms_notifications" valuePropName="checked"><Switch /> Enable SMS Notifications</Form.Item>
                            <Button icon={<SendOutlined />} onClick={() => handleTestSend('sms')}>Send Test SMS</Button>
                        </Col>
                    </Row>
                    <Divider><HistoryOutlined /> Notification Log (Last 100)</Divider>
                    <Table
                        dataSource={DUMMY_LOGS}
                        rowKey="_id"
                        pagination={{ pageSize: 5 }}
                        columns={[
                            { title: 'Time', dataIndex: 'timestamp', render: (date) => dayjs(date).fromNow() },
                            { title: 'Event', dataIndex: 'event' },
                            { title: 'Channel', dataIndex: 'channel' },
                            { title: 'Recipient', dataIndex: 'recipient' },
                            {
                                title: 'Status',
                                dataIndex: 'status',
                                render: s => <Tag color={s === 'Sent' ? 'success' : 'error'}>{s}</Tag>
                            },
                        ]}
                    />
                    <Alert message="DEMO: Real logs and analytics require backend database and API implementation." type="info" showIcon style={{ marginTop: 16 }} />
                </Tabs.TabPane>
            </Tabs>
        </Card>
    );
};

export default NotificationSettings;