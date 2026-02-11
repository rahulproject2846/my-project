"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useSocket } from '@/context/SocketContext';
import apiClient from '@/services/apiClient';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useTranslation } from 'react-i18next';
import { Table, Empty, Avatar, Tag, Space, Typography, Modal, Button, Spin } from 'antd';
import { ArrowRightOutlined, CheckCircleOutlined, SyncOutlined, ClockCircleOutlined, ExclamationCircleOutlined, InfoCircleOutlined, CloseOutlined } from '@ant-design/icons';
import { motion, AnimatePresence } from 'framer-motion';
import './LatestExchangesSection.css'; // v8.1 এর CSS ফাইল

dayjs.extend(relativeTime);
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';
const { Text, Title } = Typography;

// --- Helper Functions and Demo Data ---
const getStatusConfig = (status) => {
    const configs = {
        completed: { color: 'success', icon: <CheckCircleOutlined />, aurora: 'rgba(0, 242, 234, 0.7)' },
        pending: { color: 'warning', icon: <ClockCircleOutlined />, aurora: 'rgba(255, 193, 7, 0.7)' },
        processing: { color: 'processing', icon: <SyncOutlined spin />, aurora: 'rgba(59, 130, 246, 0.7)' },
        cancelled: { color: 'error', icon: <ExclamationCircleOutlined />, aurora: 'rgba(212, 47, 124, 0.7)' },
    };
    return configs[status] || { color: 'default', icon: <InfoCircleOutlined />, aurora: 'rgba(160, 160, 184, 0.7)' };
};

const dummyTickerData = [ { symbol: 'BTC/USDT', price: '68.1k' }, { symbol: 'ETH/USDT', price: '3.5k' }, { symbol: 'BNB/USDT', price: '594' }, { symbol: 'SOL/USDT', price: '162' }, { symbol: 'XRP/USDT', price: '0.52' } ];

// --- Mobile Row কম্পোনেন্ট ---
const MobileRow = ({ record, isHighlighted, onRowClick }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const config = getStatusConfig(record.status);

    return (
        <motion.div 
            layout 
            className={`mobile-row-crystal ${isHighlighted ? 'new-row-highlight' : ''}`}
            variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}
            onClick={() => setIsExpanded(!isExpanded)}
        >
            <div className="accordion-header">
                <Space>
                    <Avatar src={`${BACKEND_URL}${record.from_gateway?.image_url}`} />
                    <div>
                        <Text strong>{record.amount_sent.toFixed(2)} {record.from_gateway?.symbol}</Text>
                        <Text type="secondary" style={{ display: 'block', fontSize: '0.8rem' }}>to {record.to_gateway?.symbol}</Text>
                    </div>
                </Space>
                <Tag color={config.color} icon={config.icon}>{record.status}</Tag>
            </div>
            <AnimatePresence>
                {isExpanded && (
                    <motion.div 
                        className="accordion-content"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                    >
                        <div className="modal-detail-row" data-label="User"><strong>{record.user ? `${record.user.username.substring(0, 5)}` : 'Guest'}</strong></div>
                        <div className="modal-detail-row" data-label="Received"><strong>{record.amount_received.toFixed(2)} {record.to_gateway?.symbol}</strong></div>
                        <div className="modal-detail-row" data-label="Time"><strong>{dayjs(record.createdAt).fromNow()}</strong></div>
                        <Button type="primary" block style={{ marginTop: '12px' }} onClick={(e) => {e.stopPropagation(); onRowClick(record);}}>View Full Details</Button>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};


const LatestExchangesSection = () => {
    const { t } = useTranslation();
    const socket = useSocket();
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [highlightedRow, setHighlightedRow] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTx, setSelectedTx] = useState(null);
    const [visibleCount, setVisibleCount] = useState(10);
    const [isMobileView, setIsMobileView] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobileView(window.innerWidth <= 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const fetchInitialTransactions = async () => { 
        setLoading(true);
        try {
            const response = await apiClient.get('/transactions/public/latest');
            setTransactions(response.data || []);
        } catch (error) { 
            console.error("Failed to fetch initial transactions", error); 
        } finally { 
            setLoading(false); 
        }
    };
    useEffect(() => {
        fetchInitialTransactions();
    }, []);

    useEffect(() => {
        if (!socket) return;
        const handleNewTransaction = (newTransaction) => {
            setTransactions(prev => [newTransaction, ...prev.slice(0, 19)]);
            setHighlightedRow(newTransaction._id);
            setTimeout(() => setHighlightedRow(''), 3500);
        };
        socket.on('new_transaction', handleNewTransaction);
        return () => socket.off('new_transaction', handleNewTransaction);
    }, [socket]);

    const handleRowClick = (record) => {
        setSelectedTx(record);
        setIsModalOpen(true);
    };

    // <-- পরিবর্তন শুরু: টেবিলের কলাম নতুন করে সাজানো হলো -->
    const columns = [
        {
            title: 'User',
            key: 'user',
            render: (record) => (<Text>{record.user ? `${record.user.username.substring(0, 5)}` : 'Guest'}</Text>)
        },
        {
            title: 'Sent',
            key: 'sent',
            render: (record) => (
                <Space>
                    <Avatar src={`${BACKEND_URL}${record.from_gateway?.image_url}`} />
                    <Text strong>{record.amount_sent.toFixed(2)} {record.from_gateway?.symbol}</Text>
                </Space>
            )
        },
        {
            title: 'Received',
            key: 'received',
            render: (record) => (
                <Space>
                    <Avatar size="small" src={`${BACKEND_URL}${record.to_gateway?.image_url}`} />
                    <Text strong>{record.amount_received.toFixed(2)} {record.to_gateway?.symbol}</Text>
                </Space>
            )
        },
        {
            title: 'Time',
            key: 'time',
            dataIndex: 'createdAt',
            align: 'right', // টেক্সট ডানে অ্যালাইন করা হলো
            render: (date) => <Text type="secondary">{dayjs(date).fromNow()}</Text>
        },
        {
            title: 'Status',
            key: 'status',
            dataIndex: 'status',
            align: 'right', // টেক্সট ডানে অ্যালাইন করা হলো
            render: (status) => {
                const config = getStatusConfig(status);
                return <Tag color={config.color} icon={config.icon}>{status.toUpperCase()}</Tag>
            }
        },
    ];
    // <-- পরিবর্তন শেষ -->
    
    const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
    const rowVariants = {
        hidden: { opacity: 0, y: 20, scale: 0.98 },
        visible: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 30 } }
    };

    const renderDesktopView = () => (
        <Table
            dataSource={transactions.slice(0, visibleCount)}
            columns={columns}
            rowKey="_id"
            pagination={false}
            loading={false}
            locale={{ emptyText: <Empty description={t('noRecentTransactions', 'No recent transactions to display.')} /> }}
            onRow={(record) => ({
                onClick: () => handleRowClick(record),
                style: { '--status-aurora': getStatusConfig(record.status).aurora }
            })}
            components={{
                body: { 
                    wrapper: (props) => <motion.tbody {...props} variants={containerVariants} initial="hidden" animate="visible" />,
                    row: (props) => <motion.tr {...props} variants={rowVariants} className={`crystal-row ${props['data-row-key'] === highlightedRow ? 'new-row-highlight' : ''}`} />
                },
            }}
        />
    );

    const renderMobileView = () => (
        <motion.div className="mobile-table-view" layout>
            <AnimatePresence>
                {transactions.slice(0, visibleCount).map(tx => (
                    <MobileRow key={tx._id} record={tx} isHighlighted={tx._id === highlightedRow} onRowClick={handleRowClick} />
                ))}
            </AnimatePresence>
        </motion.div>
    );
    
    return (
        <div className="section-container">
            <header className="section-header">
                <h2 className="section-title">The Global <span className="highlight">Data Stream</span></h2>
                <p className="section-description">Witness real-time transactions from across the globe. Our terminal provides a live, transparent view of our exchange activity.</p>
            </header>

            <motion.div 
                className="data-stream-container"
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
            >
                <div className="stream-header">
                    <div className="ticker-content">
                        {[...dummyTickerData, ...dummyTickerData].map((d, i) => (
                            <div key={`${d.symbol}-${i}`} className="ticker-item">
                                <span className="ticker-symbol">{d.symbol}</span>
                                <span className="ticker-price">{d.price}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="stream-body">
                    {loading ? <div className="loading-spinner"><Spin size="large"/></div> : (isMobileView ? renderMobileView() : renderDesktopView())}
                </div>

                {!loading && visibleCount < transactions.length && (
                    <div className="stream-footer">
                        <Button className="load-more-btn" onClick={() => setVisibleCount(prev => prev + 10)}>Load More</Button>
                    </div>
                )}
            </motion.div>
            
            {/* <-- পরিবর্তন শুরু: মডালের নতুন ডিজাইন --> */}
            <Modal 
                open={isModalOpen} 
                onCancel={() => setIsModalOpen(false)} 
                footer={null} 
                centered 
                wrapClassName="transaction-modal"
                closable={false} // আমরা কাস্টম ক্লোজ বাটন ব্যবহার করব
            >
                {selectedTx && (
                    <div className="modal-content-wrapper">
                        <div className="modal-header">
                            <Title level={4}>Transaction Details</Title>
                            <Button shape="circle" icon={<CloseOutlined />} onClick={() => setIsModalOpen(false)} className="modal-close-btn" />
                        </div>
                        <div className="modal-details-grid">
                                    
                            <div className="modal-detail-row">
                                <Text type="secondary">Sent</Text>
                                <Text strong>{selectedTx.amount_sent.toFixed(2)} {selectedTx.from_gateway?.symbol}</Text>
                            </div>
                            <div className="modal-detail-row">
                                <Text type="secondary">Received</Text>
                                <Text strong>{selectedTx.amount_received.toFixed(2)} {selectedTx.to_gateway?.symbol}</Text>
                            </div>
                            <div className="modal-detail-row">
                                <Text type="secondary">Date</Text>
                                <Text strong>{dayjs(selectedTx.createdAt).format('DD MMM YYYY, h:mm A')}</Text>
                            </div>
                            <div className="modal-detail-row">
                                <Text type="secondary">Status</Text>
                                <Tag color={getStatusConfig(selectedTx.status).color}>{selectedTx.status.toUpperCase()}</Tag>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
            {/* <-- পরিবর্তন শেষ
            <div className="modal-detail-row">
                                <Text type="secondary">Transaction ID</Text>
                                <Text strong copyable={{ text: selectedTx.exchange_id }}>{selectedTx.exchange_id}</Text>
                            </div>  
            --> */}
        </div>
    );
};

export default LatestExchangesSection;
