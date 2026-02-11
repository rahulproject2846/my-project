// src/pages/TransactionManagement.js (v7.1 - Drawer State Fix & UI Enhancement)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Typography, Table, Button, Modal, Form, Input, Select, message, Popconfirm, Tag,
    Tooltip, Space, Drawer, Spin, Row, Col,
    Alert, DatePicker, Radio, Avatar, Checkbox, Descriptions, Card, Empty, List, Dropdown, Statistic, Timeline
} from 'antd';
import {
    EditOutlined, CopyOutlined, EyeOutlined, SyncOutlined, FlagOutlined,
    CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined,
    UndoOutlined, PrinterOutlined, FileExcelOutlined, FilterOutlined, DownOutlined, SwapOutlined,
    UserOutlined, DollarCircleOutlined, InfoCircleOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useAuth } from '../hooks/useAuth';

dayjs.extend(relativeTime);

const { Option } = Select;
const { Search } = Input;
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

// Helper: Status Configuration
const statusMap = {
    pending: { color: 'gold', icon: <ClockCircleOutlined /> },
    processing: { color: 'blue', icon: <SyncOutlined spin /> },
    completed: { color: 'green', icon: <CheckCircleOutlined /> },
    cancelled: { color: 'red', icon: <CloseCircleOutlined /> },
    refunded: { color: 'purple', icon: <UndoOutlined /> },
};

const TransactionManagement = () => {
    const { user: adminUser } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isDrawerVisible, setIsDrawerVisible] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [tableSize, setTableSize] = useState('middle');
    const [updatingId, setUpdatingId] = useState(null);
    const [isEditModalVisible, setIsEditModalVisible] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);
    const [editForm] = Form.useForm();
    const [isBulkUpdateModalVisible, setIsBulkUpdateModalVisible] = useState(false);
    const [bulkUpdateForm] = Form.useForm();
    const [filters, setFilters] = useState({});
    
    const [isUserDrawerVisible, setUserDrawerVisible] = useState(false);
    const [viewingUser, setViewingUser] = useState(null);
    const [userSummaryLoading, setUserSummaryLoading] = useState(false);

    const copyToClipboard = (text) => {
        if (!text) return;
        navigator.clipboard.writeText(text).then(() => message.success('Copied!'));
    };

    const fetchTransactions = useCallback(async (currentFilters = {}) => {
        setLoading(true);
        try {
            const params = {
                searchText: currentFilters.searchText,
                statusFilter: currentFilters.statusFilter,
                dateRangeStart: currentFilters.dateRange ? dayjs(currentFilters.dateRange[0]).format('YYYY-MM-DD') : undefined,
                dateRangeEnd: currentFilters.dateRange ? dayjs(currentFilters.dateRange[1]).format('YYYY-MM-DD') : undefined,
            };
            const response = await apiClient.get('/transactions/admin/all-detailed', { params });
            setTransactions(response.data.transactions || []);
        } catch (error) {
            message.error('Failed to load transaction data.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTransactions(filters);
    }, [fetchTransactions, filters]);
    
    const handleFilterSubmit = (values) => {
        const newFilters = {
            searchText: values.searchText,
            statusFilter: values.statusFilter ? values.statusFilter.join(',') : undefined,
            dateRange: values.dateRange
        };
        setFilters(newFilters);
    };

    const handleStatusUpdate = useCallback(async (transactionId, newStatus) => {
        setUpdatingId(transactionId);
        const payload = { status: newStatus };
        if (newStatus === 'completed') {
            payload.completedBy = adminUser.id;
        }
        try {
            const response = await apiClient.put(`/transactions/admin/${transactionId}/status`, payload);
            setTransactions(prev => prev.map(tx => tx._id === transactionId ? response.data : tx));
            message.success(`Status updated to ${newStatus}`);
        } catch (error) {
            message.error(`Update failed: ${error.response?.data?.message || 'Server error'}`);
        } finally {
            setUpdatingId(null);
        }
    }, [adminUser]);

    const handleGenericUpdate = useCallback(async (transactionId, values, successMessage) => {
        setUpdatingId(transactionId);
        try {
            const response = await apiClient.put(`/transactions/admin/${transactionId}`, values);
            setTransactions(prev => prev.map(tx => tx._id === transactionId ? response.data : tx));
            message.success(successMessage);
            setIsEditModalVisible(false);
        } catch (error) {
            message.error(`Update failed: ${error.response?.data?.message || 'Server error'}`);
        } finally {
            setUpdatingId(null);
        }
    }, []);
    
    const handleEditFormSubmit = (values) => {
        handleGenericUpdate(editingTransaction._id, values, 'Transaction updated successfully!');
    };

    const handleBulkStatusUpdate = async (values) => {
        const { status } = values;
        message.loading({ content: `Updating ${selectedRowKeys.length} transactions...`, key: 'bulkUpdate' });
        const updatePromises = selectedRowKeys.map(id => 
            apiClient.put(`/transactions/admin/${id}/status`, { status, completedBy: status === 'completed' ? adminUser.id : undefined })
        );
        try {
            await Promise.all(updatePromises);
            message.success({ content: `${selectedRowKeys.length} transactions updated!`, key: 'bulkUpdate', duration: 2 });
            setSelectedRowKeys([]);
            fetchTransactions(filters);
        } catch (error) {
            message.error({ content: `Bulk update failed`, key: 'bulkUpdate', duration: 2 });
        } finally {
            setIsBulkUpdateModalVisible(false);
        }
    };

    const showDrawer = useCallback((tx) => { setSelectedTransaction(tx); setIsDrawerVisible(true); }, []);
    const showEditModal = useCallback((tx) => {
        setEditingTransaction(tx);
        editForm.setFieldsValue({ admin_notes: tx.admin_notes, is_flagged: tx.is_flagged || false });
        setIsEditModalVisible(true);
    }, [editForm]);
    
    const showUserDrawer = useCallback(async (user) => {
        if (!user) return;
        setUserSummaryLoading(true);
        setUserDrawerVisible(true);
        try {
            const response = await apiClient.get(`/users/${user._id}/summary`);
            setViewingUser(response.data);
        } catch (error) {
            message.error("Failed to load user summary.");
        } finally {
            setUserSummaryLoading(false);
        }
    }, []);
    
    const columns = useMemo(() => [
        // ... columns definition from previous step ...
        { title: 'Exchange ID', dataIndex: 'exchange_id', fixed: 'left', width: 180, render: (text, record) => <a onClick={() => showDrawer(record)}>{text}</a> },
        { title: 'User', dataIndex: 'user', render: (user) => user ? <Button type="link" onClick={() => showUserDrawer(user)}>{user.username}</Button> : <Tag>Guest</Tag> },
        { title: 'Sent', dataIndex: 'amount_sent', render: (val, r) => <Text>{r.from_gateway?.symbol} <strong>{val?.toFixed(2)}</strong></Text> },
        { title: 'Received', dataIndex: 'amount_received', render: (val, r) => <Text type="success">{r.to_gateway?.symbol} <strong>{val?.toFixed(2)}</strong></Text> },
        { title: 'Date', dataIndex: 'createdAt', render: (date) => dayjs(date).format('DD MMM, hh:mm A'), sorter: (a, b) => dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix(), defaultSortOrder: 'descend' },
        { title: 'Status', dataIndex: 'status', width: 180, render: (status, record) => {
            if (updatingId === record._id) return <Spin size="small" />;
            return (<Dropdown menu={{ items: Object.keys(statusMap).map(s => ({ key: s, label: s.toUpperCase() })), onClick: ({ key }) => handleStatusUpdate(record._id, key) }} trigger={['click']}><Tag color={statusMap[status]?.color} style={{cursor: 'pointer', minWidth: 100, textAlign: 'center' }}>{status.toUpperCase()} <DownOutlined /></Tag></Dropdown>);
        }},
        { title: 'Actions', key: 'action', fixed: 'right', width: 120, render: (_, record) => (<Space><Tooltip title="View Details"><Button icon={<EyeOutlined />} onClick={() => showDrawer(record)} /></Tooltip><Tooltip title="Edit / Flag"><Button icon={<EditOutlined />} onClick={() => showEditModal(record)} /></Tooltip></Space>)}
    ], [showDrawer, showUserDrawer, showEditModal, handleStatusUpdate, updatingId]);

    // --- ড্রয়ার বন্ধ করার জন্য সঠিক হ্যান্ডলার ---
    const closeTransactionDrawer = () => {
        setIsDrawerVisible(false);
        setSelectedTransaction(null);
    };

    const closeUserDrawer = () => {
        setUserDrawerVisible(false);
        setViewingUser(null);
    };

    return (
        <div style={{ padding: '24px' }}>
            <Title level={2} style={{ marginBottom: '24px' }}>⚙️ Transaction Management</Title>
            
            <Card style={{ marginBottom: 24 }}>
                 <Form layout="vertical" onFinish={handleFilterSubmit}>
                    {/* ... Filter Form JSX ... */}
                 </Form>
            </Card>

            <Card>
                <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                    {/* ... Table Header Buttons JSX ... */}
                </Row>
                <Table 
                    size={tableSize} 
                    rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} 
                    columns={columns} 
                    dataSource={transactions} 
                    loading={loading} 
                    rowKey="_id" 
                    scroll={{ x: 1300 }} 
                />
            </Card>
            
            <Modal title="Edit Transaction" open={isEditModalVisible} onOk={editForm.submit} onCancel={() => setIsEditModalVisible(false)} confirmLoading={updatingId === editingTransaction?._id}>
                {/* ... Edit Modal Form JSX ... */}
            </Modal>

            <Modal title="Bulk Update Transaction Status" open={isBulkUpdateModalVisible} onOk={bulkUpdateForm.submit} onCancel={() => setIsBulkUpdateModalVisible(false)}>
                {/* ... Bulk Update Modal Form JSX ... */}
            </Modal>

            <Drawer title="Transaction Details" width={720} onClose={closeTransactionDrawer} open={isDrawerVisible}>
                {selectedTransaction ? (
                    <Space direction="vertical" style={{ width: '100%' }} size="large">
                        <Card title="Core Details">
                            <Descriptions bordered column={2} size="small">
                                <Descriptions.Item label={<><InfoCircleOutlined /> Exchange ID</>} span={2}><Text strong copyable>{selectedTransaction.exchange_id}</Text></Descriptions.Item>
                                <Descriptions.Item label={<><UserOutlined /> User</>}>{selectedTransaction.user?.username || "Guest"}</Descriptions.Item>
                                <Descriptions.Item label="Status"><Tag color={statusMap[selectedTransaction.status]?.color} icon={statusMap[selectedTransaction.status]?.icon}>{selectedTransaction.status.toUpperCase()}</Tag></Descriptions.Item>
                                <Descriptions.Item label="Date Created">{dayjs(selectedTransaction.createdAt).format('DD MMM YYYY, h:mm A')}</Descriptions.Item>
                                <Descriptions.Item label="Last Updated">{dayjs(selectedTransaction.updatedAt).fromNow()}</Descriptions.Item>
                            </Descriptions>
                        </Card>
                        <Card title="Financial Details">
                             <Descriptions bordered column={2} size="small">
                                <Descriptions.Item label="Sent From" span={2}><Space><Avatar size="small" src={selectedTransaction.from_gateway?.image_url}/>{selectedTransaction.from_gateway?.name}</Space></Descriptions.Item>
                                <Descriptions.Item label="Sent Amount">{selectedTransaction.amount_sent?.toFixed(2)} {selectedTransaction.from_gateway?.symbol}</Descriptions.Item>
                                <Descriptions.Item label="Rate">{selectedTransaction.exchange_rate_at_transaction}</Descriptions.Item>
                                <Descriptions.Item label="Receive To" span={2}><Space><Avatar size="small" src={selectedTransaction.to_gateway?.image_url}/>{selectedTransaction.to_gateway?.name}</Space></Descriptions.Item>
                                <Descriptions.Item label="Received Amount">{selectedTransaction.amount_received?.toFixed(2)} {selectedTransaction.to_gateway?.symbol}</Descriptions.Item>
                                <Descriptions.Item label="Profit (Est.)"><Text type={selectedTransaction.profit > 0 ? 'success' : 'danger'}>৳{selectedTransaction.profit?.toFixed(2)}</Text></Descriptions.Item>
                            </Descriptions>
                        </Card>
                        <Card title="User Provided Information">
                            <Descriptions bordered column={1} size="small">
                                <Descriptions.Item label="Receiving Account">{selectedTransaction.user_provided_account_number}</Descriptions.Item>
                                <Descriptions.Item label="Contact Number">{selectedTransaction.user_provided_contact_number}</Descriptions.Item>
                                <Descriptions.Item label="Payment TXN ID">{selectedTransaction.user_provided_transaction_id}</Descriptions.Item>
                            </Descriptions>
                        </Card>
                        <Card title="Admin Section">
                             <Descriptions bordered column={1} size="small">
                                <Descriptions.Item label="Completed By">{selectedTransaction.completedBy?.username || 'N/A'}</Descriptions.Item>
                                <Descriptions.Item label="Admin Notes">{selectedTransaction.admin_notes || "No notes"}</Descriptions.Item>
                                <Descriptions.Item label={<><FlagOutlined /> Flagged</>}>{selectedTransaction.is_flagged ? <Tag color="red">Yes</Tag> : 'No'}</Descriptions.Item>
                            </Descriptions>
                        </Card>
                    </Space>
                ) : <Empty />}
            </Drawer>

            <Drawer title="User Quick View" width={500} open={isUserDrawerVisible} onClose={closeUserDrawer}>
                <Spin spinning={userSummaryLoading}>
                    {viewingUser ? (
                        <>
                            <div style={{ textAlign: 'center', marginBottom: 24 }}>
                                <Avatar size={64} icon={<UserOutlined />} src={viewingUser.user.avatar_url} />
                                <Title level={4} style={{ margin: '8px 0 0' }}>{viewingUser.user.username}</Title>
                                <Text type="secondary">{viewingUser.user.email}</Text>
                                <br />
                                <Text type="secondary">Member Since: {dayjs(viewingUser.user.createdAt).format('DD MMM YYYY')}</Text>
                            </div>
                            <Row gutter={16}>
                                <Col span={12}><Card><Statistic title="Total Transactions" value={viewingUser.totalTransactions} prefix={<SwapOutlined />} /></Card></Col>
                                <Col span={12}><Card><Statistic title="Total Volume (BDT)" value={viewingUser.totalVolume.toFixed(2)} prefix="৳" precision={2} /></Card></Col>
                            </Row>
                            <Title level={5} style={{marginTop: 24, marginBottom: 16}}>Last 5 Transactions</Title>
                            <List
                                itemLayout="horizontal"
                                dataSource={viewingUser.last5Transactions}
                                renderItem={(item) => (
                                    <List.Item>
                                        <List.Item.Meta
                                            avatar={<Avatar src={item.from_gateway.image_url} />}
                                            title={<a href="#">{`${item.amount_sent.toFixed(2)} ${item.from_gateway.symbol} → ${item.amount_received.toFixed(2)} ${item.to_gateway.symbol}`}</a>}
                                            description={<><Text copyable>{item.exchange_id}</Text><div style={{marginTop: 4}}><Tag color={statusMap[item.status]?.color}>{item.status.toUpperCase()}</Tag><Text type="secondary" style={{marginLeft: 8}}>{dayjs(item.createdAt).fromNow()}</Text></div></>}
                                        />
                                    </List.Item>
                                )}
                            />
                        </>
                    ) : <Empty />}
                </Spin>
            </Drawer>
        </div>
    );
};

export default TransactionManagement;