// =================================================================
// FILE 1: models/News.js
// DESCRIPTION: Notun News database model. Ei file-ti apnar `models` folder-e toiri korun.
// =================================================================

const mongoose = require('mongoose');

const NewsSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'News title is required.'],
        trim: true,
        unique: true
    },
    content: {
        type: String,
        required: [true, 'News content is required.'],
    },
    excerpt: { // For showing a short summary on the main site
        type: String,
        required: [true, 'A short excerpt is required.'],
        trim: true,
        maxlength: [200, 'Excerpt cannot be more than 200 characters']
    },
    image_url: {
        type: String,
        required: false, // Image is optional
        trim: true
    },
    is_active: {
        type: Boolean,
        default: true
    },
    author: { // To track which admin created the news
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true 
});

module.exports = mongoose.model('News', NewsSchema);


// =================================================================
// FILE 2: routes/newsRoutes.js
// DESCRIPTION: News manage korar jonno notun API route. Ei file-ti apnar `routes` folder-e toiri korun.
// =================================================================

const express = require('express');
const router = express.Router();
const News = require('../models/News');
const auth = require('../middleware/authMiddleware');
const authorizeAdmin = require('../middleware/adminMiddleware');

// --- PUBLIC ROUTE: Get all active news for the main website ---
router.get('/', async (req, res, next) => {
    try {
        const news = await News.find({ is_active: true }).sort({ createdAt: -1 }).limit(6);
        res.status(200).json(news);
    } catch (error) { next(error); }
});

// --- ADMIN ROUTE: Get all news for the admin panel ---
router.get('/admin/all', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const allNews = await News.find({}).populate('author', 'username').sort({ createdAt: -1 });
        res.status(200).json(allNews);
    } catch (error) { next(error); }
});

// --- ADMIN ROUTE: Create a new news article ---
router.post('/admin', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const { title, content, excerpt, image_url, is_active } = req.body;
        const newNews = new News({
            title,
            content,
            excerpt,
            image_url,
            is_active,
            author: req.user.id
        });
        await newNews.save();
        res.status(201).json(newNews);
    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ message: 'A news article with this title already exists.' });
        next(error);
    }
});

// --- ADMIN ROUTE: Update a news article ---
router.put('/admin/:id', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const updatedNews = await News.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!updatedNews) return res.status(404).json({ message: 'News article not found.' });
        res.status(200).json(updatedNews);
    } catch (error) { next(error); }
});

// --- ADMIN ROUTE: Delete a news article ---
router.delete('/admin/:id', auth, authorizeAdmin, async (req, res, next) => {
    try {
        const deletedNews = await News.findByIdAndDelete(req.params.id);
        if (!deletedNews) return res.status(404).json({ message: 'News article not found.' });
        res.status(200).json({ message: 'News article deleted successfully.' });
    } catch (error) { next(error); }
});

module.exports = router;


// =================================================================
// FILE 3: server.js (UPDATED)
// DESCRIPTION: Notun `newsRoutes` jog korun. Ei code-ti apnar `server.js` file-e add korun.
// =================================================================

/* Apnar server.js file-e onanno route-er shathe nicher line-gulo jog korun.
   Ami apnar deya `server.js` file-er structure onujayi code-ti shajiechi.
*/

// Onno shob require statement-er por ei line-ti jog korun:
const newsRoutes = require('./routes/newsRoutes');

// ... (app.use('/api/gateways', gatewayRoutes); er moto onno shob route-er por)

// Ei line-ti jog korun:
app.use('/api/news', newsRoutes);


// =================================================================
// FILE 4: components/NewsManagement.js
// DESCRIPTION: Admin panel-er jonno notun React component. 
// Apnar admin-panel-er `components` folder-e ei file-ti toiri korun.
// =================================================================

import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Modal, Form, Input, Switch, message, Popconfirm, Tag, Tooltip, Space, Upload } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import apiClient from '../../api/axiosConfig'; // Apnar project-er apiClient file

const { TextArea } = Input;
const BACKEND_URL = 'http://localhost:5000';

const NewsManagement = () => {
    const [news, setNews] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingNews, setEditingNews] = useState(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [form] = Form.useForm();

    const fetchNews = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/news/admin/all');
            setNews(response.data || []);
        } catch (error) {
            message.error('News could not be loaded.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNews();
    }, [fetchNews]);

    const showModal = (newsItem = null) => {
        setEditingNews(newsItem);
        if (newsItem) {
            form.setFieldsValue(newsItem);
        } else {
            form.resetFields();
            form.setFieldsValue({ is_active: true });
        }
        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        setEditingNews(null);
        form.resetFields();
    };

    const handleFormSubmit = async (values) => {
        try {
            if (editingNews) {
                await apiClient.put(`/news/admin/${editingNews._id}`, values);
                message.success('News updated successfully.');
            } else {
                await apiClient.post('/news/admin', values);
                message.success('News added successfully.');
            }
            fetchNews();
            handleCancel();
        } catch (error) {
            message.error(error.response?.data?.message || 'Operation failed.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await apiClient.delete(`/news/admin/${id}`);
            message.success('News deleted successfully.');
            fetchNews();
        } catch (error) {
            message.error('Failed to delete news article.');
        }
    };

    const uploadProps = {
        name: 'image',
        action: `${BACKEND_URL}/api/upload`,
        headers: { 'x-auth-token': localStorage.getItem('token') },
        showUploadList: false,
        onChange(info) {
            if (info.file.status === 'uploading') {
                setUploading(true);
                return;
            }
            if (info.file.status === 'done') {
                setUploading(false);
                const imageUrl = info.file.response.image;
                form.setFieldsValue({ image_url: imageUrl });
                message.success(`${info.file.name} file uploaded successfully`);
            } else if (info.file.status === 'error') {
                setUploading(false);
                message.error(`${info.file.name} file upload failed.`);
            }
        },
    };

    const columns = [
        { 
            title: 'Title', 
            dataIndex: 'title',
            render: (text) => <strong>{text}</strong>
        },
        { 
            title: 'Excerpt', 
            dataIndex: 'excerpt',
            ellipsis: true,
        },
        { 
            title: 'Author', 
            dataIndex: ['author', 'username'],
            render: (author) => author || 'N/A'
        },
        { 
            title: 'Status', 
            dataIndex: 'is_active', 
            render: active => <Tag color={active ? 'green' : 'red'}>{active ? 'Active' : 'Inactive'}</Tag> 
        },
        {
            title: 'Actions', 
            key: 'action',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Edit"><Button icon={<EditOutlined />} onClick={() => showModal(record)} /></Tooltip>
                    <Popconfirm title="Are you sure to delete this news?" onConfirm={() => handleDelete(record._id)}><Button icon={<DeleteOutlined />} danger /></Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()} style={{ marginBottom: 16 }}>Add News</Button>
            <Table columns={columns} dataSource={news} loading={loading} rowKey="_id" scroll={{ x: true }} />
            <Modal title={editingNews ? 'Edit News' : 'Add News'} open={isModalVisible} onOk={form.submit} onCancel={handleCancel} width={800}>
                <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
                    <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="excerpt" label="Excerpt (Short Summary)" rules={[{ required: true, max: 200 }]}><TextArea rows={2} showCount maxLength={200} /></Form.Item>
                    <Form.Item name="content" label="Full Content" rules={[{ required: true }]}><TextArea rows={6} /></Form.Item>
                    
                    <Form.Item label="Featured Image">
                        <Space>
                            <Form.Item name="image_url" noStyle><Input placeholder="Or enter image URL manually" /></Form.Item>
                            <Upload {...uploadProps}><Button icon={<UploadOutlined />} loading={uploading}>Upload Image</Button></Upload>
                        </Space>
                    </Form.Item>

                    <Form.Item name="is_active" label="Publish" valuePropName="checked"><Switch /></Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default NewsManagement;