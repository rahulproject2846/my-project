'use client';

import React, { useState, useRef, useEffect } from 'react';
import apiClient from '@/services/apiClient';
import dayjs from 'dayjs';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { Form, Input, Button, Spin, Tag, Alert, Typography, Modal } from 'antd';
import { SearchOutlined, CheckCircleOutlined, SwapOutlined, TagOutlined, CalendarOutlined, CloseOutlined } from '@ant-design/icons';
import TestimonialModal from '@/components/common/TestimonialModal';
import { useAuth } from '@/context/AuthContext';
import './TrackExchangeSection.css'; // আমাদের নতুন CSS ফাইল

const { Title, Text, Paragraph } = Typography;

// --- Helper Functions ---
const getStatusColor = (status) => {
    switch (status) {
        case 'completed': return 'success';
        case 'pending': return 'processing';
        case 'processing': return 'processing';
        case 'cancelled': return 'error';
        case 'on_hold': return 'warning';
        default: return 'default';
    }
};

const AnimatedCounter = ({ end, duration = 1500 }) => {
    const [count, setCount] = useState(0);
    const stepTime = 20; // ms
    useEffect(() => {
        const steps = duration / stepTime;
        const increment = end / steps;
        let currentCount = 0;
        const timer = setInterval(() => {
            currentCount += increment;
            if (currentCount >= end) {
                clearInterval(timer);
                currentCount = end;
            }
            setCount(Math.ceil(currentCount));
        }, stepTime);
        return () => clearInterval(timer);
    }, [end, duration]);
    return <>{count.toLocaleString()}</>;
};

// --- Main Component ---
const TrackExchangeSection = () => {
    const { isLoggedIn } = useAuth();
    const { t } = useTranslation();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [transaction, setTransaction] = useState(null);
    const [isVisible, setIsVisible] = useState(false);
    const [isTestimonialModalOpen, setIsTestimonialModalOpen] = useState(false);
    
    const [rawId, setRawId] = useState('');
    const [displayId, setDisplayId] = useState('');

    const sectionRef = useRef(null);
    const cardRef = useRef(null);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.unobserve(entry.target);
            }
        }, { threshold: 0.2 });
        const currentRef = sectionRef.current;
        if (currentRef) observer.observe(currentRef);
        return () => { if (currentRef) observer.unobserve(currentRef); };
    }, []);

    useEffect(() => {
        const handleMouseMove = (event) => {
            if (!cardRef.current) return;
            const bounds = cardRef.current.getBoundingClientRect();
            const x = event.clientX - bounds.left;
            const y = event.clientY - bounds.top;
            cardRef.current.style.setProperty('--mouse-x', `${x}px`);
            cardRef.current.style.setProperty('--mouse-y', `${y}px`);
        };
        const currentCard = cardRef.current;
        if (currentCard) currentCard.addEventListener('mousemove', handleMouseMove);
        return () => { if (currentCard) currentCard.removeEventListener('mousemove', handleMouseMove); };
    }, []);

    const handleIdChange = (e) => {
        const val = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
        setRawId(val);
        const formatted = val.length > 2 ? `${val.substring(0, 2)}-${val.substring(2, 6)}-${val.substring(6, 20)}`.replace(/--/g, '-').replace(/-$/, '') : val;
        setDisplayId(formatted);
    };

    const handleTrack = async () => {
        setLoading(true); setError(''); setTransaction(null);
        try {
            const response = await apiClient.get(`/transactions/${rawId.trim()}`);
            setTransaction(response.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Transaction not found.');
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <>
            <section ref={sectionRef} className={`track-exchange-section section-container ${isVisible ? 'is-visible' : ''}`}>
                <header className="section-header">
                    <h2 className="section-title">
                        Mission <span className="highlight">Control</span>
                    </h2>
                    <p className="section-description">
                        Enter your unique ID to track your exchange in real-time, or monitor our live platform statistics.
                    </p>
                </header>

                <div className="command-hub-grid">
                    <div className="tracker-column-crystal" style={{ '--delay-index': 1 }}>
                        <div ref={cardRef} className="crystal-card tracker-card">
                            <div className="card-glare"></div>
                            <div className="card-content">
                                <Title level={3} className="card-title">{t('trackExchangeTitle')}</Title>
                                <Paragraph className="card-subtitle">
                                    Enter your 10-digit exchange ID below.
                                </Paragraph>
                                
                                {error && !loading && <Alert message={error} type="error" showIcon closable onClose={() => setError('')} />}
                                <Input
                                    className="crystal-input"
                                    placeholder="CX-ABCD-EFGH"
                                    size="large"
                                    value={displayId}
                                    onChange={handleIdChange}
                                    onPressEnter={handleTrack}
                                    maxLength={20}
                                    suffix={<Button className="track-button" onClick={handleTrack} loading={loading} icon={<SearchOutlined />} />}
                                />
                                
                                <div className="quick-stats-grid">
                                    <div className="quick-stat">
                                        <div className="quick-stat-label">Last Checked:</div>
                                        <div className="quick-stat-value success">{transaction ? transaction.status.toUpperCase() : 'N/A'}</div>
                                    </div>
                                    <div className="quick-stat">
                                        <div className="quick-stat-label">Need Help?</div>
                                        <div className="quick-stat-value">
                                            <Link href="/contact">Contact Support</Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="status-column-crystal" style={{ '--delay-index': 2 }}>
                        <div className="crystal-card status-panel">
                           <div className="card-glare"></div>
                           <div className="card-content">
                                <div className="status-item">
                                    <Text className="status-label">Transactions Today</Text>
                                    <Title level={3} className="status-value"><AnimatedCounter end={1482} /></Title>
                                </div>
                                <div className="status-item">
                                    <Text className="status-label">Avg. Process Time</Text>
                                    <Title level={3} className="status-value">~<AnimatedCounter end={7} /> min</Title>
                                </div>
                                <div className="status-item">
                                    <Text className="status-label">Success Rate</Text>
                                    <Title level={3} className="status-value">99.8%</Title>
                                </div>
                           </div>
                        </div>
                    </div>
                </div>
            </section>
            
            <Modal
                open={!!transaction}
                onCancel={() => setTransaction(null)}
                footer={null}
                centered
                wrapClassName="transaction-modal-crystal"
                closable={false}
            >
                {transaction && (
                    <div className="modal-content-wrapper">
                         <div className="modal-header">
                            <Title level={4}>Transaction Details</Title>
                            <Button shape="circle" icon={<CloseOutlined />} onClick={() => setTransaction(null)} className="modal-close-btn" />
                        </div>
                        <div className="modal-details-grid">
                            <div className="modal-detail-row">
                                <Text type="secondary">Transaction ID</Text>
                                <Text strong copyable={{ text: transaction.exchange_id }}>{transaction.exchange_id}</Text>
                            </div>
                            <div className="modal-detail-row">
                                <Text type="secondary">Status</Text>
                                <Tag color={getStatusColor(transaction.status)}>{transaction.status.toUpperCase()}</Tag>
                            </div>
                            <div className="modal-detail-row">
                                <Text type="secondary">You Sent</Text>
                                <Text strong>{transaction.amount_sent.toFixed(2)} {transaction.from_gateway?.symbol}</Text>
                            </div>
                            <div className="modal-detail-row">
                                <Text type="secondary">You Received</Text>
                                <Text strong>{transaction.amount_received.toFixed(2)} {transaction.to_gateway?.symbol}</Text>
                            </div>
                            <div className="modal-detail-row">
                                <Text type="secondary">Date</Text>
                                <Text strong>{dayjs(transaction.createdAt).format('DD MMM YYYY, h:mm A')}</Text>
                            </div>
                        </div>
                        {isLoggedIn && transaction.status === 'completed' && (
                            <Button block type="primary" style={{marginTop: '24px'}} onClick={() => { setTransaction(null); setIsTestimonialModalOpen(true); }}>
                                {t('leaveTestimonial')}
                            </Button>
                        )}
                    </div>
                )}
            </Modal>

            <TestimonialModal isOpen={isTestimonialModalOpen} onClose={() => setIsTestimonialModalOpen(false)} exchangeId={transaction?.exchange_id} />
        </>
    );
};

export default TrackExchangeSection;
