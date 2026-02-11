// src/components/exchange-engine/GatewayManagement.js (FINAL, CORRECTED VERSION)

import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Modal, Form, Input, Select, Switch, InputNumber, message, Popconfirm, Tag, Avatar, Space, Tooltip, Row, Col, Upload } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, DollarOutlined, UploadOutlined } from '@ant-design/icons';
import apiClient from '../../api/axiosConfig';

const { Option } = Select;

const GatewayManagement = () => {
    const [gateways, setGateways] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingGateway, setEditingGateway] = useState(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [form] = Form.useForm();

    const fetchGateways = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/gateways/admin/all-gateways');
            setGateways(response.data || []);
        } catch (error) {
            message.error('Gateways could not be loaded.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchGateways();
    }, [fetchGateways]);

    const showModal = (gateway = null) => {
        setEditingGateway(gateway);
        if (gateway) {
            form.setFieldsValue(gateway);
        } else {
            form.resetFields();
            form.setFieldsValue({
                is_active: true,
                can_send: true,
                can_receive: true,
                type: 'E-Wallet',
                reserve: 0
            });
        }
        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        setEditingGateway(null);
        form.resetFields();
    };

    const handleFormSubmit = async (values) => {
        try {
            if (editingGateway) {
                await apiClient.put(`/gateways/admin/gateways/${editingGateway._id}`, values);
                message.success('Gateway updated successfully.');
            } else {
                await apiClient.post('/gateways/admin/gateways', values);
                message.success('Gateway added successfully.');
            }
            fetchGateways();
            handleCancel();
        } catch (error) {
            message.error(error.response?.data?.message || 'Operation failed.');
        }
    };

    const handleDelete = async (id) => {
        try {
            await apiClient.delete(`/gateways/admin/gateways/${id}`);
            message.success('Gateway deleted successfully.');
            fetchGateways();
        } catch (error) {
            message.error('Failed to delete gateway.');
        }
    };

    const uploadProps = {
        name: 'image',
        action: `${process.env.REACT_APP_API_URL}/api/upload`,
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
            title: 'Icon',
            dataIndex: 'image_url',
            key: 'image',
            render: (imageUrl) => <Avatar src={imageUrl ? `${process.env.REACT_APP_API_URL}${imageUrl}` : undefined} icon={<DollarOutlined />} />
        },
        { title: 'Name', dataIndex: 'name' },
        { title: 'Symbol', dataIndex: 'symbol' },
        { title: 'Currency', dataIndex: 'currency_symbol' },
        { title: 'Reserve', dataIndex: 'reserve', align: 'right' },
        { title: 'Status', dataIndex: 'is_active', render: active => <Tag color={active ? 'green' : 'red'}>{active ? 'Active' : 'Inactive'}</Tag> },
        {
            title: 'Actions', key: 'action',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Edit"><Button icon={<EditOutlined />} onClick={() => showModal(record)} /></Tooltip>
                    <Popconfirm title="Are you sure?" onConfirm={() => handleDelete(record._id)}><Button icon={<DeleteOutlined />} danger /></Popconfirm>
                </Space>
            )
        }
    ];

    return (
        <div>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()} style={{ marginBottom: 16 }}>Add New Gateway</Button>
            <Table columns={columns} dataSource={gateways} loading={loading} rowKey="_id" scroll={{ x: true }} />
            <Modal title={editingGateway ? 'Edit Gateway' : 'Add New Gateway'} open={isModalVisible} onOk={form.submit} onCancel={handleCancel}>
                {/* 
                    ======================================================
                    +++ THIS IS THE CORRECTED LINE WITH NO TYPO +++
                    ======================================================
                */}
                <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
                    <Form.Item name="name" label="Gateway Name" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="symbol" label="Unique Symbol" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="currency_symbol" label="Currency (e.g., BDT, USD)" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="type" label="Type" initialValue="E-Wallet"><Select><Option value="Mobile Banking">Mobile Banking</Option><Option value="E-Wallet">E-Wallet</Option><Option value="Crypto">Crypto</Option><Option value="Bank">Bank</Option></Select></Form.Item>
                    
                    <Form.Item label="Icon">
                        <Space direction="vertical" style={{ width: '100%' }}>
                            <Form.Item name="image_url" noStyle>
                                <Input placeholder="Enter image URL manually" />
                            </Form.Item>
                            <span>Or</span>
                            <Upload {...uploadProps}>
                                <Button icon={<UploadOutlined />} loading={uploading}>Click to Upload</Button>
                            </Upload>
                        </Space>
                    </Form.Item>

                    <Form.Item name="reserve" label="Reserve Amount"><InputNumber style={{ width: '100%' }} /></Form.Item>
                    <Form.Item name="our_account" label="Our Account Details"><Input /></Form.Item>
                    <Row gutter={16}>
                        <Col span={8}><Form.Item name="is_active" label="Active" valuePropName="checked"><Switch /></Form.Item></Col>
                        <Col span={8}><Form.Item name="can_send" label="Can Send" valuePropName="checked"><Switch /></Form.Item></Col>
                        <Col span={8}><Form.Item name="can_receive" label="Can Receive" valuePropName="checked"><Switch /></Form.Item></Col>
                    </Row>
                </Form>
            </Modal>
        </div>
    );
};

export default GatewayManagement;