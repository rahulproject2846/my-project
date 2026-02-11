// src/pages/NotificationManagement.js (v2.7 - FINAL FIX for Invariant Error)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Table, Button, Modal, Form, Input, Switch, InputNumber, message, Popconfirm,
    Tooltip, Space, Typography, Tag, Row, Col, Card, Alert, Segmented, Spin, Empty, Select, DatePicker
} from 'antd';
import {
    PlusOutlined, EditOutlined, DeleteOutlined, DragOutlined, SaveOutlined,
    EyeOutlined, UsergroupAddOutlined, FieldTimeOutlined, BarChartOutlined,
    GlobalOutlined, IdcardOutlined, InfoCircleOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import dayjs from 'dayjs';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';

const { Title, Text, Paragraph } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

// --- Live Preview Helper Component ---
const NotificationPreview = ({ form }) => {
    const messageEn = Form.useWatch('message_en', form) || "Your notification text will appear here...";
    return (
        <div style={{ marginTop: '16px', padding: '12px', background: '#fafafa', borderRadius: '8px', border: '1px solid #d9d9d9' }}>
            <Text strong>Live Website Preview:</Text>
            <div style={{ marginTop: '8px', background: '#1d1d1d', padding: '8px 16px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <InfoCircleOutlined style={{ color: '#38bdf8' }} />
                <Text style={{ color: 'white', fontFamily: 'monospace' }}>{messageEn}</Text>
            </div>
        </div>
    );
};

// --- Draggable Body Row Component ---
const DraggableBodyRow = ({ index, className, style, ...restProps }) => {
    return (
        <Draggable draggableId={String(restProps['data-row-key'])} index={index} key={restProps['data-row-key']}>
            {(provided, snapshot) => (
                <tr
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    style={{
                        ...style,
                        ...provided.draggableProps.style,
                        backgroundColor: snapshot.isDragging ? '#e6f7ff' : '',
                    }}
                    className={`${className}${snapshot.isDragging ? ' drag-active' : ''}`}
                    {...restProps}
                />
            )}
        </Draggable>
    );
};

const NotificationManagement = () => {
    const [notifications, setNotifications] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingNotification, setEditingNotification] = useState(null);
    const [loading, setLoading] = useState(true);
    const [form] = Form.useForm();
    const [isOrderChanged, setIsOrderChanged] = useState(false);
    const [viewMode, setViewMode] = useState('Table');

    const fetchNotifications = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/notifications/admin/all');
            const sortedData = (response.data || []).sort((a, b) => a.display_order - b.display_order);
            setNotifications(sortedData);
            setIsOrderChanged(false);
        } catch (error) {
            message.error('Failed to load notifications.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const showModal = (notification = null) => {
        setEditingNotification(notification);
        if (notification) {
            form.setFieldsValue({
                ...notification,
                schedule: [
                    notification.start_time ? dayjs(notification.start_time) : null,
                    notification.end_time ? dayjs(notification.end_time) : null
                ]
            });
        } else {
            form.resetFields();
            form.setFieldsValue({ is_active: true, display_order: notifications.length, target_audience: ['All Users'] });
        }
        setIsModalVisible(true);
    };

    const handleCancel = () => { setIsModalVisible(false); };

    const handleFormSubmit = async (values) => {
        const payload = {
            ...values,
            start_time: values.schedule && values.schedule[0] ? values.schedule[0].toISOString() : null,
            end_time: values.schedule && values.schedule[1] ? values.schedule[1].toISOString() : null,
        };
        delete payload.schedule;

        try {
            if (editingNotification) {
                await apiClient.put(`/notifications/admin/${editingNotification._id}`, payload);
                message.success('Notification updated.');
            } else {
                await apiClient.post('/notifications/admin', payload);
                message.success('Notification added.');
            }
            fetchNotifications();
            handleCancel();
        } catch (error) { message.error(error.response?.data?.message || 'Operation failed.'); }
    };
    
    const handleDelete = async (id) => {
        try {
            await apiClient.delete(`/notifications/admin/${id}`);
            message.success('Notification deleted.');
            fetchNotifications();
        } catch (error) { message.error('Failed to delete.'); }
    };
    
    const handleSaveOrder = async () => {
        setLoading(true);
        const priorityPayload = notifications.map((n, index) => ({ id: n._id, display_order: index }));
        try {
            await apiClient.post('/notifications/admin/update-order', { priorities: priorityPayload });
            message.success('Display order saved!');
            setIsOrderChanged(false);
        } catch (error) {
            message.error('Failed to save order.');
        } finally {
            setLoading(false);
        }
    };
    
    const onDragEnd = (result) => {
        const { source, destination } = result;
        if (!destination) return;
        if (source.index === destination.index && source.droppableId === destination.droppableId) return;

        const items = Array.from(notifications);
        const [reorderedItem] = items.splice(source.index, 1);
        items.splice(destination.index, 0, reorderedItem);
        
        setNotifications(items);
        setIsOrderChanged(true);
    };

    const columns = [
        { key: 'sort', render: () => <DragOutlined style={{ cursor: 'grab', color: '#999' }} /> },
        { title: 'Message (EN)', dataIndex: 'message_en', ellipsis: true },
        { title: 'Message (BN)', dataIndex: 'message_bn', ellipsis: true },
        { title: 'Audience', dataIndex: 'target_audience', render: (tags) => <>{(tags || []).map(tag => <Tag key={tag}>{tag}</Tag>)}</> },
        { title: 'Schedule', key: 'schedule', render: (r) => r.start_time ? `${dayjs(r.start_time).format('DD/MM/YY')} - ${dayjs(r.end_time).format('DD/MM/YY')}`: 'Always Active'},
        { title: 'Performance (CTR)', key: 'ctr', render: (r) => `${r.clicks || 0} / ${r.impressions || 0}`},
        { title: 'Active', dataIndex: 'is_active', render: active => <Tag color={active ? 'green' : 'red'}>{active ? 'Yes' : 'No'}</Tag> },
        {
            title: 'Action', key: 'action',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Edit"><Button icon={<EditOutlined />} onClick={() => showModal(record)} /></Tooltip>
                    <Popconfirm title="Are you sure?" onConfirm={() => handleDelete(record._id)}><Button icon={<DeleteOutlined />} danger /></Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div style={{ padding: '24px' }}>
            <Title level={2}>📢 Audience Engagement Hub</Title>
            <Paragraph type="secondary">Create, schedule, and target notifications for your users.</Paragraph>
            
            <Card>
                <Space style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>Add New Notification</Button>
                    <Segmented
                        options={['Table', 'Card View']}
                        value={viewMode}
                        onChange={setViewMode}
                    />
                    {isOrderChanged && (
                        <Alert 
                            message="Display order has changed." 
                            type="info" 
                            showIcon
                            action={
                                <Button size="small" type="primary" icon={<SaveOutlined />} onClick={handleSaveOrder}>
                                    Save Order
                                </Button>
                            } 
                        />
                    )}
                </Space>

                <DragDropContext onDragEnd={onDragEnd}>
                    {loading ? <Spin /> : notifications.length === 0 ? (
                        <Empty description="No notifications to display" />
                    ) : (
                        viewMode === 'Table' ? (
                            <Droppable droppableId="notifications-droppable">
                                {(provided) => (
                                    <Table
                                        columns={columns}
                                        dataSource={notifications}
                                        rowKey="_id"
                                        pagination={false}
                                        {...provided.droppableProps}
                                        ref={provided.innerRef}
                                        components={{
                                            body: {
                                                row: (props) => {
                                                    const index = notifications.findIndex(n => n._id === props['data-row-key']);
                                                    return <DraggableBodyRow index={index} {...props} />;
                                                },
                                            },
                                        }}
                                    />
                                )}
                            </Droppable>
                        ) : ( // Card View
                            <Droppable droppableId="notifications-droppable">
                                {(provided) => (
                                    <div ref={provided.innerRef} {...provided.droppableProps}>
                                        <Row gutter={[16, 16]}>
                                            {notifications.map((notification, index) => (
                                                <Draggable key={notification._id} draggableId={notification._id} index={index}>
                                                    {(provided) => (
                                                        <Col 
                                                            xs={24} sm={12} md={8}
                                                            ref={provided.innerRef}
                                                            style={{ ...provided.draggableProps.style, marginBottom: '16px' }}
                                                        >
                                                            <div {...provided.draggableProps} {...provided.dragHandleProps}>
                                                                <Card
                                                                    title={notification.message_en}
                                                                    extra={
                                                                        <Space>
                                                                            <Tooltip title="Edit"><Button icon={<EditOutlined />} onClick={() => showModal(notification)} /></Tooltip>
                                                                            <Popconfirm title="Are you sure?" onConfirm={() => handleDelete(notification._id)}><Button icon={<DeleteOutlined />} danger /></Popconfirm>
                                                                        </Space>
                                                                    }
                                                                >
                                                                    <Paragraph ellipsis={{ rows: 2 }}>{notification.message_bn}</Paragraph>
                                                                    <Text type="secondary">Audience: {(notification.target_audience || []).join(', ')}</Text>
                                                                    <br/>
                                                                    <Text type="secondary">Status: <Tag color={notification.is_active ? 'green' : 'red'}>{notification.is_active ? 'Active' : 'Inactive'}</Tag></Text>
                                                                </Card>
                                                            </div>
                                                        </Col>
                                                    )}
                                                </Draggable>
                                            ))}
                                        </Row>
                                        {provided.placeholder}
                                    </div>
                                )}
                            </Droppable>
                        )
                    )}
                </DragDropContext>
            </Card>

            <Modal 
                title={editingNotification ? 'Edit Notification' : 'Add New Notification'} 
                open={isModalVisible} 
                onOk={form.submit} 
                onCancel={handleCancel}
                width={700}
                destroyOnClose
            >
                <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
                    <Form.Item name="message_en" label="Message (English)" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
                    <Form.Item name="message_bn" label="Message (Bengali)" rules={[{ required: true }]}><Input.TextArea rows={2} /></Form.Item>
                    <Form.Item name="link" label="CTA Link (Optional)"><Input placeholder="e.g., /blog/new-feature" /></Form.Item>
                    
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="schedule" label="Schedule (Start Time - End Time)">
                                <RangePicker showTime format="YYYY-MM-DD HH:mm" style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                             <Form.Item name="target_audience" label="Target Audience">
                                 <Select mode="multiple" allowClear style={{ width: '100%' }} placeholder="Select audience">
                                     <Option value="All Users">All Users</Option>
                                     <Option value="Logged-in Users">Logged-in Users</Option>
                                     <Option value="Non-logged-in">Non-logged-in</Option>
                                     <Option value="Admins">Admins</Option>
                                 </Select>
                             </Form.Item>
                        </Col>
                    </Row>
                    
                    <Row gutter={16}>
                        <Col span={8}>
                            <Form.Item name="display_order" label="Display Order" initialValue={0} hidden><InputNumber/></Form.Item>
                            <Form.Item name="is_active" label="Is Active" valuePropName="checked" initialValue={true}><Switch /></Form.Item>
                        </Col>
                    </Row>
                    <NotificationPreview form={form} />
                </Form>
            </Modal>
        </div>
    );
};

export default NotificationManagement;