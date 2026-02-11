"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Table, Spin, Typography, Tag, Avatar, Input, DatePicker, Modal, Button } from 'antd';
import apiClient from '@/services/apiClient';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import './page.css';

dayjs.extend(relativeTime);

const { Title, Text, Paragraph } = Typography;
const { Search } = Input;
const { RangePicker } = DatePicker;

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

const getStatusColor = (status) => {
    switch (status) {
        case 'completed': return '#28a745';
        case 'pending': return '#ffc107';
        case 'processing': return '#17a2b8';
        default: return '#6c757d';
    }
};

const LedgerPage = () => {
    const [allTransactions, setAllTransactions] = useState([]);
    const [filteredTransactions, setFilteredTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchText, setSearchText] = useState('');
    const [dateRange, setDateRange] = useState(null);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [selectedTx, setSelectedTx] = useState(null);

    useEffect(() => {
        setLoading(true);
        apiClient.get('/transactions/my-history')
            .then(res => {
                const data = res.data || [];
                setAllTransactions(data);
                setFilteredTransactions(data);
            })
            .catch(error => console.error("Failed to fetch transaction history:", error))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        let data = [...allTransactions];
        if (searchText) {
            data = data.filter(tx => tx.exchange_id.toLowerCase().includes(searchText.toLowerCase()));
        }
        if (dateRange) {
            data = data.filter(tx => dayjs(tx.createdAt).isAfter(dateRange[0]) && dayjs(tx.createdAt).isBefore(dateRange[1]));
        }
        setFilteredTransactions(data);
    }, [searchText, dateRange, allTransactions]);

    const showModal = (record) => {
        setSelectedTx(record);
        setIsModalVisible(true);
    };

    const columns = [
        {
            title: 'TRANSACTION',
            key: 'transaction',
            render: (_, record) => (
                <div className="transaction-cell-v2">
                    <Avatar.Group maxCount={2}>
                        <Avatar src={`${BACKEND_URL}${record.from_gateway.image_url}`} />
                        <Avatar src={`${BACKEND_URL}${record.to_gateway.image_url}`} />
                    </Avatar.Group>
                    <div>
                        <Text strong>{record.amount_sent.toFixed(2)} {record.from_gateway.symbol} → {record.amount_received.toFixed(2)} {record.to_gateway.symbol}</Text>
                        <Text type="secondary" className="transaction-id" copyable={{ text: record.exchange_id }}>ID: {record.exchange_id}</Text>
                    </div>
                </div>
            )
        },
        { title: 'DATE', dataIndex: 'createdAt', key: 'date', render: (date) => dayjs(date).format('DD MMM, YYYY') },
        { title: 'STATUS', dataIndex: 'status', key: 'status', render: (status) => <Tag color={getStatusColor(status)} className="status-tag-v2">{status.toUpperCase()}</Tag> },
        { title: 'ACTION', key: 'action', render: (_, record) => <Button type="link" onClick={() => showModal(record)} className="details-button">View Details</Button> }
    ];

    return (
        <>
            <div className="ledger-page-content">
                <Title level={2} className="page-header-title">Transaction Ledger</Title>
                <div className="ledger-table-container-v2">
                    <div className="table-header-controls-v2">
                        <Search placeholder="Search by Transaction ID" onSearch={setSearchText} allowClear />
                        <RangePicker />
                    </div>
                    <Table 
                        dataSource={filteredTransactions} 
                        columns={columns} 
                        loading={loading} 
                        rowKey="_id" 
                        pagination={{ pageSize: 10 }}
                    />
                </div>
            </div>
            
            <Modal
                title={`Transaction: ${selectedTx?.exchange_id}`}
                open={isModalVisible}
                onCancel={() => setIsModalVisible(false)}
                footer={null}
                wrapClassName="transaction-details-modal-v2"
            >
                {selectedTx && (
                    <div className="modal-details-content">
                        <div className="detail-row"><Text type="secondary">Status</Text><Tag color={getStatusColor(selectedTx.status)}>{selectedTx.status.toUpperCase()}</Tag></div>
                        <div className="detail-row"><Text type="secondary">You Sent</Text><Text strong>{selectedTx.amount_sent.toFixed(2)} {selectedTx.from_gateway.symbol}</Text></div>
                        <div className="detail-row"><Text type="secondary">You Received</Text><Text strong>{selectedTx.amount_received.toFixed(2)} {selectedTx.to_gateway.symbol}</Text></div>
                        <div className="detail-row"><Text type="secondary">Receiving Account</Text><Text strong>{selectedTx.user_provided_account_number}</Text></div>
                        <div className="detail-row"><Text type="secondary">Contact Number</Text><Text strong>{selectedTx.user_provided_contact_number}</Text></div>
                        <div className="detail-row"><Text type="secondary">Payment TxID</Text><Text strong>{selectedTx.user_provided_transaction_id}</Text></div>
                        <div className="detail-row"><Text type="secondary">Date</Text><Text strong>{dayjs(selectedTx.createdAt).format('DD MMM YYYY, h:mm A')}</Text></div>
                    </div>
                )}
            </Modal>
        </>
    );
};

export default LedgerPage;