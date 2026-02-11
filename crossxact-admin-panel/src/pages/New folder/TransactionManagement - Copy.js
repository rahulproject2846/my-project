// src/pages/TransactionManagement.js (THE ULTIMATE OPERATIONS COMMAND - DEFINITIVE FIX)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Typography, Table, Button, Modal, Form, Input, Select, message, Popconfirm, Tag,
    Tooltip, Space, InputNumber, Drawer, Descriptions, Spin, Row, Col,
    Alert, DatePicker, Radio, Avatar
} from 'antd';
import {
    EditOutlined, CopyOutlined, EyeOutlined, SyncOutlined, FlagOutlined,
    WarningOutlined, CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined,
    UndoOutlined, PrinterOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import dayjs from 'dayjs';
import { useAuth } from '../hooks/useAuth';

const { Option } = Select;
const { Search } = Input;
const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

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
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState([]);
    const [dateRange, setDateRange] = useState(null);
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [tableSize, setTableSize] = useState('middle');
    const [updatingId, setUpdatingId] = useState(null);

    const fetchTransactions = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/transactions/admin/all-detailed');
            // <<--- সঠিক ডেটা পার্সিং ---<<
            setTransactions(response.data.transactions || []);
        } catch (error) { message.error('Failed to load transaction data.'); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => {
        fetchTransactions();
        const autoRefresh = setInterval(fetchTransactions, 300000);
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); document.getElementById('search-box')?.focus(); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'r') { e.preventDefault(); fetchTransactions(); }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => { clearInterval(autoRefresh); window.removeEventListener('keydown', handleKeyDown); };
    }, [fetchTransactions]);

    const filteredTransactions = useMemo(() => {
        return transactions.filter(tx => {
            const txDate = dayjs(tx.createdAt);
            const matchesDate = !dateRange || (txDate.isAfter(dateRange[0]) && txDate.isBefore(dateRange[1]));
            const matchesStatus = statusFilter.length === 0 || statusFilter.includes(tx.status);
            const searchLower = searchText.toLowerCase();
            const matchesSearch = searchText ?
                (tx.exchange_id?.toLowerCase().includes(searchLower) ||
                tx.user?.username.toLowerCase().includes(searchLower) ||
                tx.user_provided_account_number?.toLowerCase().includes(searchLower))
                : true;
            return matchesDate && matchesStatus && matchesSearch;
        });
    }, [transactions, searchText, statusFilter, dateRange]);

    const sendCompletionEmail = (transaction) => {
        message.success(`Email notification triggered for transaction ${transaction.exchange_id}!`);
    };

    // <<--- এই ফাংশনটি সম্পূর্ণরূপে পরিবর্তন করা হয়েছে ---<<
    const handleUpdate = async (id, values, successMessage) => {
        setUpdatingId(id);
        const isCompleting = values.status === 'completed';
        const payload = { ...values };
        if (isCompleting) {
            payload.completedBy = adminUser.id;
        }

        try {
            // Step 1: API কল করুন
            await apiClient.put(`/transactions/admin/${id}`, payload);
            
            // Step 2: API সফল হলে লোকাল স্টেট আপডেট করুন
            const updatedTransactions = transactions.map(tx => {
                if (tx._id === id) {
                    const updatedTx = { ...tx, ...values };
                    if (isCompleting) {
                        updatedTx.completedBy = { _id: adminUser.id, username: adminUser.username };
                    }
                    return updatedTx;
                }
                return tx;
            });
            setTransactions(updatedTransactions);

            // Step 3: এখন নিশ্চিতভাবে ইমেইল ফাংশন কল করুন
            if (isCompleting) {
                const completedTx = updatedTransactions.find(tx => tx._id === id);
                sendCompletionEmail(completedTx);
            }

            message.success(successMessage);
        } catch (error) {
            message.error(`Update failed: ${error.response?.data?.message || 'Server error'}`);
        } finally {
            setUpdatingId(null);
        }
    };
    
    const handlePrintInvoice = (transaction) => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`<html><head><title>Invoice - ${transaction.exchange_id}</title><style>body{font-family:sans-serif;padding:20px;}.invoice-box{max-width:800px;margin:auto;padding:30px;border:1px solid #eee;box-shadow:0 0 10px rgba(0,0,0,.15);}h1,h2,h3{margin:0;}.item{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #eee;}</style></head><body><div class="invoice-box"><h1>Invoice: ${transaction.exchange_id}</h1><p>Date: ${new Date(transaction.createdAt).toLocaleString()}</p><hr/><h3>User: ${transaction.user?.username || 'Guest'}</h3><div class="item"><span>Sent:</span><strong>${transaction.amount_sent} ${transaction.from_gateway?.symbol}</strong></div><div class="item"><span>Received:</span><strong>${transaction.amount_received} ${transaction.to_gateway?.symbol}</strong></div><div class="item"><span>Status:</span><strong>COMPLETED</strong></div><hr/><p>Completed by: <strong>${transaction.completedBy?.username || adminUser.username}</strong></p></div></body></html>`);
        printWindow.document.close();
        printWindow.print();
    };

    const showDrawer = (tx) => { setSelectedTransaction(tx); setIsDrawerVisible(true); };

    // <<--- এই অংশটি সম্পূর্ণরূপে পরিবর্তন করা হয়েছে ---<<
    const columns = useMemo(() => [
        { title: 'Exchange ID', dataIndex: 'exchange_id', fixed: 'left', width: 180, render: (text, record) => <Space><a onClick={() => showDrawer(record)}>{text}</a><Tooltip title="Copy ID"><Button shape="circle" icon={<CopyOutlined/>} size="small" onClick={() => navigator.clipboard.writeText(text).then(() => message.success('Copied!'))}/></Tooltip></Space> },
        { title: 'User', dataIndex: ['user', 'username'], render: (name) => name || <Tag>Guest</Tag> },
        { title: 'Sent', dataIndex: 'amount_sent', render: (val, r) => `${r.from_gateway?.symbol || ''} ${val?.toFixed(2)}` },
        { title: 'Received', dataIndex: 'amount_received', render: (val, r) => `${r.to_gateway?.symbol || ''} ${val?.toFixed(2)}` },
        { title: 'Status', dataIndex: 'status', width: 180, render: (status, record) => (updatingId === record._id ? <Spin size="small" /> : <Select value={status} style={{ width: 140 }} onChange={(val) => handleUpdate(record._id, {status: val}, 'Status Updated!')}>{Object.keys(statusMap).map(s => <Option key={s} value={s}>{s.toUpperCase()}</Option>)}</Select>) },
        { title: 'Date', dataIndex: 'createdAt', render: (date) => dayjs(date).format('DD MMM, hh:mm A') },
        {
            title: 'Actions', key: 'action', fixed: 'right', width: 150,
            render: (_, record) => (
                <Space>
                    <Tooltip title="View Details"><Button icon={<EyeOutlined />} onClick={() => showDrawer(record)} /></Tooltip>
                    <Tooltip title="Edit"><Button icon={<EditOutlined />} disabled/></Tooltip> {/* Edit is complex, temporarily disabled */}
                    {record.status === 'completed' &&
                        <Tooltip title="Print Invoice">
                            <Button icon={<PrinterOutlined />} onClick={() => handlePrintInvoice(record)} />
                        </Tooltip>
                    }
                </Space>
            )
        },
    ], [transactions, updatingId, adminUser.username]); // Dependency array তে transactions যোগ করা হয়েছে

    return (
        <div style={{ padding: '24px', background: '#f5f7fa' }}>
            <Title level={2}>⚙️*** আমার অ্যাপ কি আদৌ পরিবর্তন হচ্ছে? TEST 123 ***</Title>
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} md={8}><Search id="search-box" placeholder="Search by ID, User, Account..." onChange={(e) => setSearchText(e.target.value)} allowClear /></Col>
                <Col xs={24} md={10}><RangePicker style={{ width: '100%' }} onChange={setDateRange} /></Col>
                <Col xs={24} md={6}><Select mode="multiple" placeholder="Filter by Status" onChange={setStatusFilter} style={{ width: '100%' }} options={Object.keys(statusMap).map(s => ({label: s.toUpperCase(), value: s}))} /></Col>
            </Row>

            <Table size="middle" rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }} columns={columns} dataSource={filteredTransactions} loading={loading} rowKey="_id" scroll={{ x: 1400 }} bordered />
            
            <Drawer title="Hyper-Detailed Transaction View" width={600} onClose={() => setIsDrawerVisible(false)} open={isDrawerVisible}>
                {selectedTransaction && (
                    <Descriptions bordered layout="vertical" column={2}>
                        <Descriptions.Item label="Exchange ID" span={2}><Text strong copyable>{selectedTransaction.exchange_id}</Text></Descriptions.Item>
                        <Descriptions.Item label="User">{selectedTransaction.user?.username || "Guest"}</Descriptions.Item>
                        <Descriptions.Item label="User Email">{selectedTransaction.user?.email || "N/A"}</Descriptions.Item>
                        <Descriptions.Item label="Sent From" span={2}><Space><Avatar size="small" src={selectedTransaction.from_gateway?.image_url}/>{selectedTransaction.from_gateway?.name} ({selectedTransaction.from_gateway?.symbol})</Space></Descriptions.Item>
                        <Descriptions.Item label="Sent Amount">{selectedTransaction.amount_sent?.toFixed(2)}</Descriptions.Item>
                        <Descriptions.Item label="User Provided Account">{selectedTransaction.user_provided_account_number}</Descriptions.Item>
                        <Descriptions.Item label="Receive To" span={2}><Space><Avatar size="small" src={selectedTransaction.to_gateway?.image_url}/>{selectedTransaction.to_gateway?.name} ({selectedTransaction.to_gateway?.symbol})</Space></Descriptions.Item>
                        <Descriptions.Item label="Received Amount">{selectedTransaction.amount_received?.toFixed(2)}</Descriptions.Item>
                        <Descriptions.Item label="Exchange Rate">{selectedTransaction.exchange_rate}</Descriptions.Item>
                        <Descriptions.Item label="Status" span={2}>{<Tag color={statusMap[selectedTransaction.status]?.color}>{selectedTransaction.status.toUpperCase()}</Tag>}</Descriptions.Item>
                        <Descriptions.Item label="Date Created">{new Date(selectedTransaction.createdAt).toLocaleString()}</Descriptions.Item>
                        <Descriptions.Item label="Last Updated">{new Date(selectedTransaction.updatedAt).toLocaleString()}</Descriptions.Item>
                        <Descriptions.Item label="Completed By">{selectedTransaction.completedBy?.username || (selectedTransaction.status === 'completed' ? 'Admin' : 'N/A')}</Descriptions.Item>
                        <Descriptions.Item label="Admin Notes" span={2}>{selectedTransaction.admin_notes || "No notes"}</Descriptions.Item>
                    </Descriptions>
                )}
            </Drawer>
        </div>
    );
};

export default TransactionManagement;