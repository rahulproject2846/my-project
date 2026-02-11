'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar, Typography, Tag, Modal, List, Spin, Skeleton } from 'antd';
import { useSocket } from '@/context/SocketContext';
import apiClient from '@/services/apiClient';
import './OurReservesSection.css'; // আমাদের নতুন CSS ফাইল

const { Text, Title } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// --- ReserveCard কম্পোনেন্ট (ক্রিস্টাল ইফেক্ট এবং গ্লেয়ার সহ) ---
const ReserveCard = ({ gateway, onCardClick, flashingCardId }) => {
    const cardRef = useRef(null);
    const glareRef = useRef(null);
    const MAX_RESERVE = gateway.max_reserve || 500000;
    const fillPercent = Math.min((gateway.reserve / MAX_RESERVE), 1);

    // 3D Tilt এবং Glare ইফেক্টের জন্য Mouse Events
    const handleMouseMove = (e) => {
        const { clientX, clientY, currentTarget } = e;
        const rect = currentTarget.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        // Glare এর পজিশন সেট করা
        if (glareRef.current) {
            glareRef.current.style.transform = `translate(${x - 100}px, ${y - 100}px)`;
            glareRef.current.style.opacity = '0.8';
        }

        // 3D Tilt
        const xPct = (clientX - rect.left - rect.width / 2) / 20;
        const yPct = (clientY - rect.top - rect.height / 2) / 20;
        if (cardRef.current) {
            cardRef.current.style.transform = `perspective(1000px) rotateY(${xPct}deg) rotateX(${-yPct}deg)`;
        }
    };
    
    const handleMouseLeave = () => {
        if (cardRef.current) {
            cardRef.current.style.transform = `perspective(1000px) rotateY(0deg) rotateX(0deg)`;
        }
        if (glareRef.current) {
            glareRef.current.style.opacity = '0';
        }
    };

    return (
        <div 
            className="reserve-card-wrapper" 
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            <div 
                ref={cardRef}
                className={`reserve-card-crystal ${flashingCardId === gateway._id ? 'flash' : ''}`}
                onClick={() => onCardClick(gateway)}
                data-currency-symbol={gateway.currency?.symbol || '$'}
            >
                <div className="card-glare" ref={glareRef}></div>
                <div className="card-content">
                    <div className="card-header">
                        {/* --- পরিবর্তন শুরু --- */}
                        {/* Avatar src এখন BACKEND_URL সহ সম্পূর্ণ পাথ ব্যবহার করছে */}
                        <Avatar size={52} src={`${BACKEND_URL}${gateway.image_url}`} />
                        {/* --- পরিবর্তন শেষ --- */}
                        <div className="card-title-wrapper">
                           <Title level={5}>{gateway.currency.name}</Title>
                           <Tag>{gateway.type}</Tag>
                        </div>
                    </div>
                    
                    <div className="card-body">
                        <Text className="body-label">Available Reserve</Text>
                        <Title level={2} className="reserve-amount">
                            {(gateway.reserve || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </Title>
                        <div className="reserve-bar">
                           <div 
                                className="reserve-bar-fill"
                                style={{ '--fill-percent': fillPercent }}
                           />
                        </div>
                    </div>
                    
                    <div className="card-footer">
                        <span>Processing Time:</span>
                        <strong>{gateway.processing_time || '5-10 Minutes'}</strong>
                    </div>
                </div>
            </div>
        </div>
    );
};

const OurReservesSection = ({ gateways }) => {
    console.log("BACKEND_URL value is:", BACKEND_URL);
    const { t } = useTranslation();
    const [isVisible, setIsVisible] = useState(false);
    const sectionRef = useRef(null);
    const socket = useSocket();
    
    const [liveReserves, setLiveReserves] = useState(() => gateways);
    const [flashingCardId, setFlashingCardId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedGateway, setSelectedGateway] = useState(null);
    const [modalData, setModalData] = useState([]);
    const [isModalLoading, setIsModalLoading] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.unobserve(entry.target);
            }
        }, { threshold: 0.2 });
        const currentRef = sectionRef.current;
        if (currentRef) { observer.observe(currentRef); }
        return () => { if (currentRef) { observer.unobserve(currentRef); } };
    }, []);

    useEffect(() => {
        if (socket) {
            socket.on('reserve_updated', (updatedGateway) => {
                setLiveReserves(prevReserves => 
                    prevReserves.map(r => r._id === updatedGateway._id ? { ...r, reserve: updatedGateway.reserve } : r)
                );
                setFlashingCardId(updatedGateway._id);
                setTimeout(() => setFlashingCardId(null), 1500); // অ্যানিমেশন দীর্ঘায়িত করা হলো
            });
            return () => socket.off('reserve_updated');
        }
    }, [socket]);
    
    const handleCardClick = async (gateway) => {
        setSelectedGateway(gateway);
        setIsModalOpen(true);
        setIsModalLoading(true);
        try {
            const response = await apiClient.get(`/transactions/public/latest?gateway=${gateway._id}`);
            setModalData(response.data);
        } catch (error) {
            console.error("Failed to fetch gateway transactions", error);
            setModalData([]);
        } finally {
            setIsModalLoading(false);
        }
    };
    
    const displayReserves = (liveReserves || []).filter(g => g.is_active && g.is_public && g.reserve > 0).slice(0, 5);

    return (
        <>
            <section className={`our-reserves-section section-container ${isVisible ? 'is-visible' : ''}`} ref={sectionRef}>
                <header className="section-header">
                    <h2 className="section-title">Our <span className="highlight">Liquidity Pool</span></h2>
                    <p className="section-description">
                        Explore our real-time reserves. Transparency is key to trust. See our active gateways and their current liquidity.
                    </p>
                </header>
                
                <div className="reserves-grid-crystal">
                    {displayReserves.map((gateway) => (
                        <ReserveCard 
                            key={gateway._id} 
                            gateway={gateway}
                            onCardClick={handleCardClick}
                            flashingCardId={flashingCardId}
                        />
                    ))}
                </div>
            </section>
            
            <Modal
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                centered
                wrapClassName="reserve-modal-crystal"
                closable={false}
            >
                {isModalLoading ? 
                    <List itemLayout="horizontal" dataSource={[1, 2, 3]} renderItem={() => (
                        <List.Item><Skeleton active avatar paragraph={{ rows: 1 }} /></List.Item>
                    )}/>
                    :
                    <List
                        header={<Title level={4}>Recent Transactions via <span className="highlight">{selectedGateway?.currency.name}</span></Title>}
                        itemLayout="horizontal"
                        dataSource={modalData}
                        renderItem={item => (
                            <List.Item>
                                <List.Item.Meta
                                    avatar={<Avatar src={`${BACKEND_URL}${item.from_gateway.image_url}`} />}
                                    title={`Exchange from ${item.from_gateway.symbol} to ${item.to_gateway.symbol}`}
                                    description={`Amount: ${item.amount_sent.toLocaleString()}`}
                                />
                            </List.Item>
                        )}
                        locale={{ emptyText: 'No recent transactions found for this gateway.' }}
                    />
                }
            </Modal>
        </>
    );
};

export default OurReservesSection;
