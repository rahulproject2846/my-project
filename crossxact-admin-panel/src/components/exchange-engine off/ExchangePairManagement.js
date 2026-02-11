// src/components/exchange-engine/ExchangePairManagement.js (FINAL & CORRECTED API PATH)

import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Modal, Form, Select, Switch, InputNumber, message, Popconfirm, Tag, Tooltip, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import apiClient from '../../api/axiosConfig';

const { Option } = Select;

const ExchangePairManagement = () => {
    const [pairs, setPairs] = useState([]);
    const [gateways, setGateways] = useState([]);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingPair, setEditingPair] = useState(null);
    const [loading, setLoading] = useState(true);
    const [form] = Form.useForm();

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [pairsResponse, gatewaysResponse] = await Promise.all([
                apiClient.get('/gateways/admin/all-pairs'),
                apiClient.get('/gateways/admin/all-gateways')
            ]);
            setPairs(pairsResponse.data || []);
            setGateways(gatewaysResponse.data.filter(g => g.is_active) || []);
        } catch (error) {
            message.error('Data could not be loaded.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const showModal = (pair = null) => {
        setEditingPair(pair);
        if (pair) {
            form.setFieldsValue({
                ...pair,
                from_gateway: pair.from_gateway?._id,
                to_gateway: pair.to_gateway?._id
            });
        } else {
            form.resetFields();
            form.setFieldsValue({ is_active: true, rate: 1, commission_percentage: 0, fixed_fee: 0 });
        }
        setIsModalVisible(true);
    };

    const handleCancel = () => {
        setIsModalVisible(false);
        setEditingPair(null);
        form.resetFields();
    };

    const handleFormSubmit = async (values) => {
        try {
            if (editingPair) {
                // +++ পরিবর্তন এখানে: সঠিক URL ব্যবহার করা হয়েছে +++
                await apiClient.put(`/gateways/admin/pairs/${editingPair._id}`, values);
                message.success('Pair updated successfully.');
            } else {
                await apiClient.post('/gateways/admin/pairs', values);
                message.success('New pair added successfully.');
            }
            fetchData();
            handleCancel();
        } catch (error) {
            message.error(error.response?.data?.message || 'Operation failed.');
        }
    };

    const handleDelete = async (id) => {
        try {
            // +++ পরিবর্তন এখানে: সঠিক URL ব্যবহার করা হয়েছে +++
            await apiClient.delete(`/gateways/admin/pairs/${id}`);
            message.success('Pair deleted successfully.');
            fetchData();
        } catch (error) {
            message.error('Failed to delete pair.');
        }
    };
    
    const columns = [
        { title: 'From', dataIndex: ['from_gateway', 'symbol'], render: symbol => <Tag color="blue">{symbol || 'N/A'}</Tag> },
        { title: 'To', dataIndex: ['to_gateway', 'symbol'], render: symbol => <Tag color="cyan">{symbol || 'N/A'}</Tag> },
        { title: 'Rate', dataIndex: 'rate', align: 'right', render: val => typeof val === 'number' ? val.toFixed(4) : 'N/A' },
        { title: 'Commission %', dataIndex: 'commission_percentage', align: 'right', render: val => typeof val === 'number' ? `${val}%` : 'N/A' },
        { title: 'Fixed Fee', dataIndex: 'fixed_fee', align: 'right', render: val => typeof val === 'number' ? val.toFixed(2) : 'N/A' },
        { title: 'Status', dataIndex: 'is_active', render: active => <Tag color={active ? 'green' : 'red'}>{active ? 'Active' : 'Inactive'}</Tag> },
        {
            title: 'Actions', key: 'action',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Edit"><Button icon={<EditOutlined />} onClick={() => showModal(record)} /></Tooltip>
                    <Popconfirm title="Are you sure?" onConfirm={() => handleDelete(record._id)}><Button icon={<DeleteOutlined />} danger /></Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()} style={{ marginBottom: 16 }}>Add New Exchange Pair</Button>
            <Table columns={columns} dataSource={pairs} loading={loading} rowKey="_id" scroll={{ x: true }} />
            <Modal title={editingPair ? 'Edit Exchange Pair' : 'Add New Exchange Pair'} open={isModalVisible} onOk={form.submit} onCancel={handleCancel}>
                <Form form={form} layout="vertical" onFinish={handleFormSubmit}>
                    <Form.Item name="from_gateway" label="From Gateway" rules={[{ required: true }]}><Select showSearch placeholder="Select a gateway">{gateways.map(g => <Option key={g._id} value={g._id}>{g.name} ({g.symbol})</Option>)}</Select></Form.Item>
                    <Form.Item name="to_gateway" label="To Gateway" rules={[{ required: true }]}><Select showSearch placeholder="Select a gateway">{gateways.map(g => <Option key={g._id} value={g._id}>{g.name} ({g.symbol})</Option>)}</Select></Form.Item>
                    <Form.Item name="rate" label="Exchange Rate"><InputNumber style={{ width: '100%' }} /></Form.Item>
                    <Form.Item name="commission_percentage" label="Commission (%)"><InputNumber style={{ width: '100%' }} min={0} max={100} /></Form.Item>
                    <Form.Item name="fixed_fee" label="Fixed Fee"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item>
                    <Form.Item name="is_active" label="Active" valuePropName="checked" initialValue={true}><Switch /></Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default ExchangePairManagement;