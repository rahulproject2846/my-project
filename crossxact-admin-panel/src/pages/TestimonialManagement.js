// src/pages/TestimonialManagement.js (v6.3 - FINAL, CORRECT & COMPLETE CODE)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Table, Switch, Button, Popconfirm, Tooltip, Space, Typography,
    Modal, Form, Input, Rate, Row, Col, Card, Statistic, Avatar,
    Segmented, Spin, App as AntdApp, Tag
} from 'antd';
import {
    PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, StarOutlined,
    CheckCircleOutlined, ClockCircleOutlined, AppstoreOutlined, BarsOutlined,
    MessageOutlined, ProjectOutlined, SmileOutlined, MehOutlined, FrownOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import dayjs from 'dayjs';
import { useAuth } from '../hooks/useAuth';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import ReactWordcloud from 'react-wordcloud';

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;

// --- Helper Components & Functions ---

// Animated Stat Card
const StatCard = ({ icon, title, value, loading }) => {
    const count = useMotionValue(0);
    const rounded = useTransform(count, latest => Math.round(latest));

    useEffect(() => {
        const controls = animate(count, value, {
            duration: 1.5,
            ease: "easeOut"
        });
        return controls.stop;
    }, [value, count]);

    return (
        <Card>
            <Spin spinning={loading}>
                <Statistic
                    title={title}
                    prefix={icon}
                    formatter={(val) => (
                        <motion.span>{rounded}</motion.span>
                    )}
                />
            </Spin>
        </Card>
    );
};

// Sentiment Analysis Helper
const getSentiment = (comment) => {
    const positiveWords = ['great', 'fast', 'easy', 'excellent', 'love', 'perfect', 'good'];
    const negativeWords = ['slow', 'bad', 'problem', 'difficult', 'issue', 'late'];
    const lowerCaseComment = comment.toLowerCase();

    if (negativeWords.some(word => lowerCaseComment.includes(word))) return { text: 'Negative', color: 'volcano', icon: <FrownOutlined /> };
    if (positiveWords.some(word => lowerCaseComment.includes(word))) return { text: 'Positive', color: 'success', icon: <SmileOutlined /> };
    return { text: 'Neutral', color: 'default', icon: <MehOutlined /> };
};

// Kanban Board প্রাথমিক কাঠামো
const initialKanbanColumns = {
    pending: { id: 'pending', title: '📥 Pending Approval', items: [] },
    approved: { id: 'approved', title: '👍 Approved', items: [] },
    featured: { id: 'featured', title: '⭐ Featured on Homepage', items: [] },
    flagged: { id: 'flagged', title: '🚩 Flagged for Review', items: [] },
};

// --- Main Component ---
const TestimonialManagement = () => {
    const { user } = useAuth();
    const { message: antdMessage } = AntdApp.useApp();
    const [testimonials, setTestimonials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingTestimonial, setEditingTestimonial] = useState(null);
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [viewMode, setViewMode] = useState('table');
    const [kanbanData, setKanbanData] = useState(initialKanbanColumns);
    const [isReplying, setIsReplying] = useState(null);
    const [form] = Form.useForm();

    const fetchTestimonials = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/testimonials/admin/all');
            const sortedData = (response.data || []).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setTestimonials(sortedData);
        } catch (error) {
            antdMessage.error('Failed to load testimonials.');
        } finally {
            setLoading(false);
        }
    }, [antdMessage]);

    useEffect(() => { fetchTestimonials(); }, [fetchTestimonials]);

    useEffect(() => {
        const updatedKanbanData = JSON.parse(JSON.stringify(initialKanbanColumns));
        testimonials.forEach(item => {
            let statusKey = 'pending';
            if (item.is_flagged) statusKey = 'flagged';
            else if (item.is_featured) statusKey = 'featured';
            else if (item.is_approved) statusKey = 'approved';
            
            if (updatedKanbanData[statusKey]) {
                updatedKanbanData[statusKey].items.push(item);
            } else { 
                updatedKanbanData.pending.items.push(item);
            }
        });
        setKanbanData(updatedKanbanData);
    }, [testimonials]);
    
    const analyzedData = useMemo(() => {
        const total = testimonials.length;
        const approved = testimonials.filter(t => t.is_approved).length;
        const pending = total - approved;
        const wordCloudData = testimonials.map(t => t.comment).join(' ').split(/\s+/).reduce((map, word) => {
            word = word.toLowerCase().replace(/[.,!?:;()"'-]/g, '');
            if(word && word.length > 3) map[word] = (map[word] || 0) + 1;
            return map;
        }, {});
        return { total, approved, pending, avgRating: total > 0 ? (testimonials.reduce((sum, t) => sum + t.rating, 0) / total) : 0, wordCloudData: Object.keys(wordCloudData).map(key => ({text: key, value: wordCloudData[key]})) };
    }, [testimonials]);

    // TestimonialManagement.js

const handleUpdate = async (id, values) => {
    try {
        // --- পরিবর্তন: সার্ভার থেকে আসা রেসপন্সটিকে একটি ভ্যারিয়েবলে সংরক্ষণ করা ---
        const response = await apiClient.put(`/testimonials/admin/${id}`, values);
        
        // --- পরিবর্তন: সার্ভারের সম্পূর্ণ নতুন ডেটা দিয়ে স্টেট আপডেট করা ---
        setTestimonials(prev => 
            prev.map(testimonial => 
                testimonial._id === id ? response.data : testimonial
            )
        );
        return true; // সফল আপডেট নির্দেশ করার জন্য
    } catch (error) { 
        antdMessage.error('Update failed. Please try again.'); 
        return false; // ব্যর্থ আপডেট নির্দেশ করার জন্য
    }
};
    
    const handleFormSubmit = async (values) => {
        const payload = { ...values, admin_reply: values.admin_reply || '', internal_notes: values.internal_notes || '', is_approved: values.is_approved || false, is_featured: values.is_featured || false };
        if (editingTestimonial) {
            if (await handleUpdate(editingTestimonial._id, payload)) antdMessage.success('Testimonial updated!');
        } else {
            if (!user?._id) return antdMessage.error("Admin user not found.");
            payload.user = user._id;
            payload.exchange_id = `ADMIN_CREATED_${Date.now()}`;
            try { await apiClient.post('/testimonials/admin', payload); antdMessage.success('Testimonial created!'); fetchTestimonials(); }
            catch (error) { antdMessage.error('Creation failed'); }
        }
        setIsModalVisible(false);
    };

    const handleDelete = async (testimonialId) => {
        if (!testimonialId) return antdMessage.error('ID is missing.');
        try {
            await apiClient.delete(`/testimonials/admin/${testimonialId}`);
            antdMessage.success('Testimonial deleted.');
            setTestimonials(prev => prev.filter(item => item._id !== testimonialId));
        } catch (error) { antdMessage.error('Delete failed'); }
    };

    const handleKanbanDragEnd = async (result) => {
        const { source, destination, draggableId } = result;
        if (!destination) return;
        
        let update = {};
        if (destination.droppableId === 'approved') update = { is_approved: true, is_featured: false, is_flagged: false };
        else if (destination.droppableId === 'featured') update = { is_approved: true, is_featured: true, is_flagged: false };
        else if (destination.droppableId === 'flagged') update = { is_flagged: true };
        else if (destination.droppableId === 'pending') update = { is_approved: false, is_featured: false, is_flagged: false };

        antdMessage.loading({ content: 'Updating status...', key: 'dnd-update' });
        if(await handleUpdate(draggableId, update)) {
             antdMessage.success({ content: 'Status updated via Drag & Drop!', key: 'dnd-update', duration: 2 });
        } else {
             antdMessage.error({ content: 'Failed to update status!', key: 'dnd-update', duration: 2 });
        }
    };
    
    const showModal = (record = null) => { 
        setEditingTestimonial(record); 
        if (record) {
            form.setFieldsValue(record); 
        } else {
            // নতুন টেস্টিমোনিয়াল তৈরির জন্য ডিফল্ট ভ্যালু সেট করা
            form.resetFields(); 
            form.setFieldsValue({ rating: 5, is_approved: true, is_featured: false, is_flagged: false });
        }
        setIsModalVisible(true); 
    };
    
    const handleCancel = () => { setIsModalVisible(false); };
    
    const columns = useMemo(() => [
        { title: 'Author', render: (text, record) => <Space><Avatar icon={<UserOutlined />} src={record.user?.profile?.avatar_url} /><span>{record.author_name}</span></Space> },
        { title: 'Sentiment', key: 'sentiment', render: (record) => { const s = getSentiment(record.comment); return <Tag color={s.color} icon={s.icon}>{s.text}</Tag>; }},
        { title: 'Comment', dataIndex: 'comment', width: '30%', ellipsis: true },
        { title: 'Admin Reply', dataIndex: 'admin_reply', width: '20%', render: (text, record) => (isReplying === record._id ? <TextArea defaultValue={text} onBlur={(e) => { handleUpdate(record._id, { admin_reply: e.target.value }); setIsReplying(null); }} autoFocus /> : <div onClick={() => setIsReplying(record._id)}><Text type="secondary" ellipsis={{tooltip: text}}>{text || "Click to reply..."}</Text></div>)},        
        { title: 'Status', dataIndex: 'status', render: (status, record) => (<Switch checkedChildren="Approved" unCheckedChildren="Pending" checked={status === 'approved'} onChange={(checked) => {const newStatus = checked ? 'approved' : 'pending'; handleUpdate(record._id, { status: newStatus });}} />) },
        { title: 'Action', key: 'action', render: (_, record) => (<Space><Button icon={<EditOutlined />} onClick={() => showModal(record)} /><Popconfirm title="Delete?" onConfirm={() => handleDelete(record._id)}><Button icon={<DeleteOutlined />} danger /></Popconfirm></Space>)},
    ], [handleDelete, showModal, isReplying, handleUpdate]);
    
    return (
        <div style={{ padding: '24px' }}>
            <Title level={2}><StarOutlined /> Intelligent Feedback Loop</Title>
            
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} md={12}><StatCard icon={<MessageOutlined />} title="Total Testimonials" value={analyzedData.total} loading={loading} /></Col>
                <Col xs={24} md={12}><StatCard icon={<StarOutlined />} title="Average Rating" value={analyzedData.avgRating.toFixed(2)} loading={loading} /></Col>
                <Col span={24}><Card title="Keyword Cloud & Trend Analysis"><div style={{height: 200}}><ReactWordcloud words={analyzedData.wordCloudData} options={{fontSizes: [20, 60]}}/></div></Card></Col>
            </Row>

            <Card>
                <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                    <Col><Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>Add Manually</Button></Col>
                    <Col>
                        <Segmented 
                            options={[{ label: 'Table', value: 'table' }, { label: 'Workflow', value: 'kanban' }]} 
                            value={viewMode} 
                            onChange={setViewMode} 
                        />
                    </Col>
                </Row>
                
                {loading ? <Spin /> : viewMode === 'table' ? (
                    <Table rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} columns={columns} dataSource={testimonials} rowKey="_id" />
                ) : (
                    <DragDropContext onDragEnd={handleKanbanDragEnd}>
                        <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', padding: '16px 0', minHeight: 500 }}>
                            {Object.values(kanbanData).map(column => (
                                <Droppable key={column.id} droppableId={column.id}>
                                    {(provided) => (
                                        <div ref={provided.innerRef} {...provided.droppableProps} style={{ background: '#f0f2f5', padding: 8, width: 280, minWidth: 280 }}>
                                            <Title level={5}>{column.title} ({column.items.length})</Title>
                                            <div style={{maxHeight: 450, overflowY: 'auto'}}>
                                            {column.items.map((item, index) => (
                                                <Draggable key={item._id} draggableId={item._id} index={index}>
                                                    {(provided) => (<div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps} style={{ padding: 12, marginBottom: 8, backgroundColor: 'white', ...provided.draggableProps.style }} onClick={() => showModal(item)}>
                                                        <Text strong>{item.author_name}</Text>
                                                        <Paragraph ellipsis={{rows: 2}} style={{marginTop: 4}}>{item.comment}</Paragraph>
                                                    </div>)}
                                                </Draggable>
                                            ))}
                                            </div>
                                            {provided.placeholder}
                                        </div>
                                    )}
                                </Droppable>
                            ))}
                        </div>
                    </DragDropContext>
                )}
            </Card>
            
            <Modal title={editingTestimonial ? 'Edit Testimonial' : 'Add New'} open={isModalVisible} onOk={form.submit} onCancel={handleCancel} width={800} destroyOnClose>
                <Form form={form} layout="vertical" onFinish={handleFormSubmit} initialValues={{rating: 5, is_approved: true}}>
                    <Form.Item name="author_name" label="Author Name" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="rating" label="Rating" rules={[{ required: true }]}><Rate /></Form.Item>
                    <Form.Item name="comment" label="Comment" rules={[{ required: true }]}><TextArea rows={4} /></Form.Item>
                    <Form.Item name="admin_reply" label="Admin Reply (Public)"><TextArea rows={3} /></Form.Item>
                    <Form.Item name="internal_notes" label="Internal Notes (Admin Only)"><TextArea rows={2} /></Form.Item>
                    <Space>
                        <Button size="small" onClick={() => form.setFieldsValue({admin_reply: "Thank you so much for your valuable feedback!"})}>✨ Generate Positive Reply</Button>
                        <Button size="small" onClick={() => form.setFieldsValue({admin_reply: "We are truly sorry for the inconvenience and are looking into this."})}>Generate Apology</Button>
                    </Space>
                    <Row gutter={16} style={{marginTop: 16}}>
                        <Col span={8}><Form.Item name="is_approved" label="Approved" valuePropName="checked"><Switch /></Form.Item></Col>
                        <Col span={8}><Form.Item name="is_featured" label="Featured" valuePropName="checked"><Switch /></Form.Item></Col>
                        <Col span={8}><Form.Item name="is_flagged" label="Flagged" valuePropName="checked"><Switch /></Form.Item></Col>
                    </Row>
                </Form>
            </Modal>
        </div>
    );
};

const WrappedTestimonialManagement = () => (<AntdApp><TestimonialManagement /></AntdApp>);
export default WrappedTestimonialManagement;