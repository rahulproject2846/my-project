'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Table, Tabs, Spin, Button, Modal, Form, Input, Switch, message, Popconfirm, Tooltip,
    Upload, Image, Space, Tag, Row, Col, Card, Avatar, Segmented, DatePicker,
    Typography, Alert, Drawer, Timeline, Empty
} from 'antd';
import {
    EditOutlined, DeleteOutlined, PlusOutlined, UploadOutlined, ReadOutlined, UserOutlined,
    AppstoreOutlined, BarsOutlined, SearchOutlined, ProjectOutlined, HistoryOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';

const { Title, Paragraph, Text } = Typography;
const { TextArea } = Input;
const { Search } = Input;
const { TabPane } = Tabs;

const getAuthToken = () => localStorage.getItem('token');
const normFile = (e) => (Array.isArray(e) ? e : e && e.fileList);

const initialKanbanColumns = {
    idea: { id: 'idea', title: '💡 Idea', items: [] },
    draft: { id: 'draft', title: '📝 Draft', items: [] },
    in_review: { id: 'in_review', title: '👀 In Review', items: [] },
    scheduled: { id: 'scheduled', title: '⏰ Scheduled', items: [] },
    published: { id: 'published', title: '✅ Published', items: [] },
};

const SocialPreview = ({ title, summary, imageUrl }) => (
    <div style={{ border: '1px solid #e8e8e8', borderRadius: '8px', overflow: 'hidden', maxWidth: 400, margin: '0 auto' }}>
        {imageUrl ?
            <img src={imageUrl} alt="preview" style={{ width: '100%', height: '210px', objectFit: 'cover' }} /> :
            <div style={{ height: '210px', background: '#f0f2f5', display: 'grid', placeItems: 'center' }}><Text type="secondary">Image Preview</Text></div>
        }
        <div style={{ padding: '12px', background: '#f5f5f5' }}>
            <Text type="secondary" style={{ fontSize: '12px' }}>YOURWEBSITE.COM</Text>
            <Title level={5} style={{ margin: '4px 0', fontSize: '16px' }} ellipsis={{rows: 1}}>{title || 'Your Article Title'}</Title>
            <Paragraph style={{ fontSize: '14px', marginBottom: 0 }} ellipsis={{rows: 2}}>{summary || 'A brief summary of your article will appear here...'}</Paragraph>
        </div>
    </div>
);

const LivePreview = ({ form, baseImageUrl }) => {
    const title = Form.useWatch('title', form);
    const summary = Form.useWatch('summary', form);
    const imageFiles = Form.useWatch('image_upload', form);
    const imageUrlFromField = Form.useWatch('image_url', form);

    let displayImageUrl = null;
    if (imageFiles && imageFiles[0]) {
        if (imageFiles[0].response) { 
            // If customRequest was used and returned a response
            displayImageUrl = `${baseImageUrl}${imageFiles[0].response.imageUrl}`;
        } else if (imageFiles[0].url) { 
             displayImageUrl = imageFiles[0].url; // Existing image URL or temporary blob URL
        }
    } else if (imageUrlFromField) {
        displayImageUrl = `${baseImageUrl}${imageUrlFromField}`; // URL from manual input
    }

    return <SocialPreview title={title} summary={summary} imageUrl={displayImageUrl} />;
};

const SafeImage = ({ imageUrl, altText, backendUrl }) => {
    const [imageError, setImageError] = useState(false);

    useEffect(() => {
        setImageError(false);
    }, [imageUrl]);

    if (!imageUrl || imageError) {
        return <Avatar shape="square" size={60} icon={<ReadOutlined />} />;
    }

    return (
        <Image
            width={60}
            src={`${backendUrl}${imageUrl}`}
            alt={altText}
            style={{ objectFit: 'cover', borderRadius: '4px' }}
            onError={() => {
                console.warn(`Failed to load image: ${backendUrl}${imageUrl}`);
                setImageError(true);
            }}
        />
    );
};


const NewsManagement = () => {
    const { t } = useTranslation();
    const [news, setNews] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingNews, setEditingNews] = useState(null);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('table');
    const [form] = Form.useForm();
    const [searchText, setSearchText] = useState('');
    const [kanbanData, setKanbanData] = useState(initialKanbanColumns);
    const [isHistoryDrawerVisible, setIsHistoryDrawerVisible] = useState(false);

    const BACKEND_BASE_URL = useMemo(() => (apiClient.defaults.baseURL ? apiClient.defaults.baseURL.replace('/api', '') : 'http://localhost:5000'), []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/news/admin/all');
            const fetchedData = (response.data || []).map(n => ({ ...n, publish_at: n.publish_at ? dayjs(n.publish_at) : null, versions: n.versions || [] }));
            setNews(fetchedData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
        } catch (error) { message.error('Failed to load news: ' + (error.response?.data?.message || error.message)); } 
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    useEffect(() => {
        const updatedKanbanData = JSON.parse(JSON.stringify(initialKanbanColumns));
        news.forEach(item => {
            let statusKey = 'draft';
            if (item.status === 'in_review') statusKey = 'in_review';
            else if (item.status === 'idea') statusKey = 'idea';
            else if (item.is_active && item.publish_at && dayjs(item.publish_at).isAfter(dayjs())) statusKey = 'scheduled';
            else if (item.is_active) statusKey = 'published';
            if (updatedKanbanData[statusKey]) updatedKanbanData[statusKey].items.push(item);
        });
        setKanbanData(updatedKanbanData);
    }, [news]);

    const showModal = (record = null) => {
        setEditingNews(record);
        if (record) {
            const imageUrl = record.image_url ? `${BACKEND_BASE_URL}${record.image_url}` : null;
            form.setFieldsValue({ ...record, image_upload: imageUrl ? [{ uid: '-1', name: 'image.png', status: 'done', url: imageUrl }] : [] });
        } else {
            form.resetFields();
            form.setFieldsValue({ is_active: true, author_name: 'Admin', publish_at: dayjs() });
        }
        setIsModalVisible(true);
    };

    const handleCancel = () => { setIsModalVisible(false); setEditingNews(null); form.resetFields(); };

    // --- চূড়ান্ত এবং সরলীকৃত handleFormSubmit ---
    const handleFormSubmit = async (values) => {
        try {
            let finalImageUrl = values.image_url || editingNews?.image_url; // URL ইনপুট থেকে বা বিদ্যমান URL

            // যদি file upload সফল হয়, তাহলে image_upload[0].response.imageUrl পাবেন
            if (values.image_upload && values.image_upload[0]) {
                if (values.image_upload[0].response) {
                    finalImageUrl = values.image_upload[0].response.imageUrl;
                } else if (values.image_upload[0].url && !values.image_upload[0].originFileObj) {
                    // এটি একটি বিদ্যমান ছবি, URL থেকে পাথ বের করা হচ্ছে
                    try {
                        finalImageUrl = new URL(values.image_upload[0].url).pathname;
                    } catch (e) {
                        finalImageUrl = values.image_upload[0].url.includes(BACKEND_BASE_URL) ? values.image_upload[0].url.replace(BACKEND_BASE_URL, '') : values.image_upload[0].url;
                    }
                }
            } else {
                // ব্যবহারকারী ছবি সরিয়ে দিয়েছে বা কোনো ছবি নেই
                finalImageUrl = '';
            }

            const dataToSubmit = { 
                ...values, 
                image_url: finalImageUrl, 
                publish_at: values.publish_at ? values.publish_at.toISOString() : null 
            };
            delete dataToSubmit.image_upload; // এই অপ্রয়োজনীয় ফিল্ডটি সরানো হচ্ছে

            console.log('Final data being sent to API:', dataToSubmit);

            if (editingNews) {
                await apiClient.put(`/news/admin/${editingNews._id}`, dataToSubmit);
            } else {
                await apiClient.post('/news/admin', dataToSubmit);
            }

            message.success(`News article ${editingNews ? 'updated' : 'created'} successfully.`);
            fetchData();
            handleCancel();
        } catch (error) {
            console.error("Form submission error:", error.response || error);
            message.error(error.response?.data?.message || 'Operation failed. Please check console for details.');
        }
    };
    
    const handleDelete = async (id) => {
        try { await apiClient.delete(`/news/admin/${id}`); message.success('News article deleted.'); setNews(prev => prev.filter(item => item._id !== id));
        } catch (error) { message.error('Delete failed: ' + (error.response?.data?.message || error.message)); }
    };
    
    const handleKanbanDragEnd = (result) => { message.info('DEMO: Status change needs backend API call.'); };

    const filteredNews = useMemo(() => news.filter(item => searchText ? item.title.toLowerCase().includes(searchText.toLowerCase()) : true), [news, searchText]);
    const uniqueCategories = useMemo(() => [...new Set(news.map(item => item.category).filter(Boolean))].map(cat => ({ text: cat, value: cat })), [news]);

    const columns = useMemo(() => [
        { title: 'Image', dataIndex: 'image_url', key: 'image', render: (url, record) => <SafeImage imageUrl={url} altText={record.title} backendUrl={BACKEND_BASE_URL} /> },
        { title: 'Title', dataIndex: 'title', key: 'title', sorter: (a, b) => a.title.localeCompare(b.title) },
        { title: 'Category', dataIndex: 'category', key: 'category', filters: uniqueCategories, onFilter: (value, record) => record.category === value, render: cat => cat ? <Tag>{cat}</Tag> : '' },
        { title: 'Status', dataIndex: 'is_active', key: 'status', render: (isActive, record) => {
            if (isActive && record.publish_at && dayjs(record.publish_at).isAfter(dayjs())) return <Tag color="blue">Scheduled</Tag>;
            if (!isActive) return <Tag color="grey">Draft</Tag>;
            return <Tag color="green">Published</Tag>;
        }},
        { title: 'Views', dataIndex: 'view_count', key: 'views', sorter: (a, b) => a.view_count - b.view_count },
        { title: 'Published At', dataIndex: 'publish_at', key: 'published', render: (date) => date ? dayjs(date).format('DD MMM, YYYY') : 'N/A' },
        { title: 'Actions', key: 'action', fixed: 'right', width: 120, render: (_, record) => <Space><Tooltip title="Edit"><Button icon={<EditOutlined />} onClick={() => showModal(record)} /></Tooltip><Popconfirm title="Delete this article?" onConfirm={() => handleDelete(record._id)}><Tooltip title="Delete"><Button icon={<DeleteOutlined />} danger /></Tooltip></Popconfirm></Space> }
    ], [BACKEND_BASE_URL, uniqueCategories, handleDelete, showModal]);

    // --- চূড়ান্ত Upload Props ---
    const uploadProps = {
        name: 'image', // ব্যাকএন্ডের multer-এর সাথে মিলতে হবে
        listType: "picture",
        maxCount: 1,
        customRequest: async ({ file, onSuccess, onError }) => {
            const formData = new FormData();
            formData.append('image', file);

            try {
                const res = await fetch(`${apiClient.defaults.baseURL}/uploads/news`, {
                    method: 'POST',
                    body: formData,
                    headers: {
                        authorization: `Bearer ${getAuthToken()}`
                        // Content-Type set করবেন না; browser নিজে সেট করবে
                    },
                });
                const result = await res.json();
                if (res.ok) { // Check if response status is 2xx
                    onSuccess(result, file); // Pass the response data and file to onSuccess
                } else {
                    onError(new Error(result.error || 'Upload failed'));
                }
            } catch (err) {
                console.error("Upload error:", err);
                onError(err);
                message.error('File upload failed!');
            }
        },
        onChange(info) {
            if (info.file.status === 'done') {
                message.success(`${info.file.name} file uploaded successfully`);
                // আপলোড সফল হলে, image_url ফিল্ডটি খালি করে দেওয়া যেতে পারে (ঐচ্ছিক)
                // যাতে ইউজার যদি ম্যানুয়ালি URL টাইপ করে থাকে, সেটা মুছে যায় এবং আপলোড করা ফাইলটিকে প্রাধান্য দেওয়া হয়।
                form.setFieldsValue({ image_url: '' }); 
            } else if (info.file.status === 'error') {
                const errorMsg = info.file.response?.error || 'File upload failed.';
                message.error(errorMsg);
            }
        },
    };
    
    return (
        <div style={{ padding: '24px' }}>
            <Title level={2}><ReadOutlined /> Intelligent Content Studio</Title>
            <Card style={{ marginBottom: 24 }}> {/* Analytics Stats */} </Card>

            <Card>
                <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                    <Col><Space><Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>Create Article</Button><Search placeholder="Search articles..." onSearch={setSearchText} allowClear style={{ width: 250 }} /></Space></Col>
                    <Col><Segmented options={[{ label: 'Table', value: 'table', icon: <BarsOutlined /> }, { label: 'Card', value: 'card', icon: <AppstoreOutlined /> }, { label: 'Workflow', value: 'kanban', icon: <ProjectOutlined /> }]} value={viewMode} onChange={setViewMode} /></Col>
                </Row>
                
                {loading ? <div style={{textAlign: 'center', padding: '50px'}}><Spin size="large" /></div> : <>
                    {viewMode === 'table' && <Table dataSource={filteredNews} columns={columns} rowKey="_id" scroll={{ x: true }} />}
                    {viewMode === 'card' && <Row gutter={[16,16]}>{filteredNews.map(item => <Col xs={24} md={8} key={item._id}><Card hoverable cover={<SafeImage imageUrl={item.image_url} altText={item.title} backendUrl={BACKEND_BASE_URL} />} actions={[<EditOutlined key="edit" onClick={() => showModal(item)}/>, <DeleteOutlined key="delete" onClick={() => handleDelete(item._id)}/>]}><Card.Meta title={item.title} description={item.summary} /></Card></Col>)}</Row>}
                    {viewMode === 'kanban' && (
                        <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', padding: '16px 0', minHeight: 500 }}>
                            {Object.values(kanbanData).map(column => (
                                <div key={column.id} style={{ background: '#f0f2f5', padding: 8, width: 280, minWidth: 280, borderRadius: 8 }}>
                                    <Title level={5} style={{ padding: '0 8px' }}>{column.title} ({column.items.length})</Title>
                                    {column.items.map((item) => (
                                        <div key={item._id} style={{ padding: 12, margin: '0 0 8px 0', backgroundColor: 'white', borderRadius: 4 }} onClick={() => showModal(item)}>
                                            <Text strong>{item.title}</Text>
                                            <div style={{marginTop: 8}}><Tag>{item.category || 'General'}</Tag></div>
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    )}
                </>
                }
            </Card>
            
            <Modal title={editingNews ? 'Edit Article' : 'Create Article'} open={isModalVisible} onOk={form.submit} onCancel={handleCancel} width={1000} destroyOnClose>
                <Form form={form} layout="vertical" onFinish={handleFormSubmit} initialValues={{ is_active: true, author_name: 'Admin', publish_at: dayjs() }}>
                    <Tabs defaultActiveKey="1">
                        <TabPane tab="Content Editor" key="1">
                             <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input /></Form.Item>
                             <Form.Item name="summary" label="Summary"><TextArea rows={3} /></Form.Item>
                             <Form.Item name="content" label="Full Content"><TextArea rows={10} /></Form.Item>
                             <Row gutter={16}>
                                 <Col span={12}><Form.Item name="author_name" label="Author"><Input /></Form.Item></Col>
                                 <Col span={12}><Form.Item name="category" label="Category"><Input /></Form.Item></Col>
                             </Row>
                             <Form.Item name="image_upload" label="Featured Image" valuePropName="fileList" getValueFromEvent={normFile}>
                                 {/* Upload কম্পোনেন্ট এখন customRequest ব্যবহার করে ফাইল পাঠাবে */}
                                 <Upload {...uploadProps}>
                                     <Button icon={<UploadOutlined />}>Upload Image</Button>
                                 </Upload>
                             </Form.Item>
                             <Form.Item label="Or use Image URL" name="image_url">
                                 <Input placeholder="e.g., /uploads/news/image.jpg"/>
                             </Form.Item>
                             <Row gutter={16}>
                                 <Col span={12}><Form.Item name="publish_at" label="Publish Date"><DatePicker showTime style={{ width: '100%' }} /></Form.Item></Col>
                                 <Col span={12}><Form.Item name="is_active" label="Status" valuePropName="checked"><Switch checkedChildren="Published" unCheckedChildren="Draft" /></Form.Item></Col>
                             </Row>
                        </TabPane>
                        <TabPane tab="Social & SEO Preview" key="2">
                             <Row gutter={32}><Col span={12}><Title level={5}>Live Preview</Title><LivePreview form={form} baseImageUrl={BACKEND_BASE_URL}/></Col></Row>
                        </TabPane>
                        <TabPane tab="AI Content Assistant" key="3">
                            <Alert message="DEMO: AI Assistant analyzes content for SEO, readability, and suggests improvements." type="success" showIcon/>
                        </TabPane>
                           <TabPane tab="Version History" key="4" disabled={!editingNews || !editingNews.versions || editingNews.versions.length < 1}>
                               <Button onClick={() => setIsHistoryDrawerVisible(true)} icon={<HistoryOutlined/>}>View Full History</Button>
                           </TabPane>
                    </Tabs>
                </Form>
            </Modal>
            
            <Drawer title={`Version History: ${editingNews?.title}`} open={isHistoryDrawerVisible} onClose={() => setIsHistoryDrawerVisible(false)} width={800}>
                {editingNews?.versions.length > 0 ?
                    <Timeline>
                           {editingNews.versions.map(v => (
                               <Timeline.Item key={v.version}>
                                   <strong>Version {v.version}</strong> by {v.author} ({dayjs(v.savedAt).fromNow()})
                                   <p>Content: {v.content ? v.content.substring(0, 100) + '...' : 'No content'}</p> {/* Placeholder for content display */}
                               </Timeline.Item>
                           ))}
                    </Timeline>
                    : <Empty description="No version history available."/>
                }
            </Drawer>
        </div>
    );
};

export default NewsManagement;
