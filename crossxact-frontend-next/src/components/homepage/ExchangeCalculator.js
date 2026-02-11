'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import apiClient from '@/services/apiClient';
import { useAuth } from '@/context/AuthContext';
import { useNotification } from '@/context/NotificationContext';
import Select, { components } from 'react-select';
import { Spin, Button, Input, Typography, Alert } from 'antd';
import { QRCodeCanvas } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import { CopyOutlined } from '@ant-design/icons';

import './ExchangeCalculator.css';

const { Text, Title, Paragraph } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// --- সাব-কম্পোনেন্ট: কাস্টম সিলেক্ট UI ---
const CustomSelectOption = (props) => (
    <components.Option {...props}>
        <div className="select-option-item">
            {props.data.icon ? 
                <img src={props.data.icon} alt={props.data.label} className="select-option-icon" /> 
                : <span className="select-option-icon-placeholder"></span>
            }
            <span>{props.data.label}</span>
        </div>
    </components.Option>
);

const CustomSingleValue = (props) => (
    <components.SingleValue {...props}>
        <div className="select-value-item">
            {props.data.icon ?
                <img src={props.data.icon} alt={props.children} className="select-value-icon" />
                : <span className="select-value-icon-placeholder"></span>
            }
            {props.children}
        </div>
    </components.SingleValue>
);

// --- মূল কম্পোনেন্ট ---
const ExchangeCalculator = ({ gateways: initialGateways = [] }) => {
    // --- Contexts and Hooks ---
    const { isLoggedIn, openAuthModal } = useAuth();
    const { notify } = useNotification();
    const inputRef = useRef(null);
    const quickPresets = useMemo(() => [10, 25, 50, 100, 250, 500, 1000], []);
    
    // --- Core State ---
    const [step, setStep] = useState(0);
    const [progressStep, setProgressStep] = useState(1);
    const [pairs, setPairs] = useState([]);
    const [sendAmount, setSendAmount] = useState('100');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [userInput, setUserInput] = useState({ userReceiveAccount: '', userActiveNumber: '', userTransactionId: '', countryCode: '+880' });
    const [finalTransaction, setFinalTransaction] = useState(null);
    const [activePreset, setActivePreset] = useState(null);

    // ID-এর পরিবর্তে সম্পূর্ণ অবজেক্ট স্টেটে রাখা হচ্ছে
    const [selectedFrom, setSelectedFrom] = useState(null);
    const [selectedTo, setSelectedTo] = useState(null);
    
    // ক্লায়েন্ট-সাইডে মাউন্ট হওয়ার পর লোডিং অবস্থা নিয়ন্ত্রণের জন্য
    const [isClientLoaded, setIsClientLoaded] = useState(false);

    // --- Data Fetching Effect ---
    useEffect(() => {
        setIsClientLoaded(true);
        apiClient.get('/gateways/public/all-pairs')
            .then(res => setPairs(res.data || []))
            .catch(err => notify('error', 'Network Error', 'Could not load exchange pairs.'));
    }, [notify]);

    // --- Default Gateways Effect ---
    useEffect(() => {
        if (initialGateways && initialGateways.length > 1) {
            setSelectedFrom(initialGateways[0]);
            setSelectedTo(initialGateways[1]);
        }
    }, [initialGateways]);
    
    // --- Memoized Derived State ---
    const gatewayOptions = useMemo(() => 
        initialGateways.map(g => ({ 
            value: g, // value হিসেবে পুরো অবজেক্ট
            label: g.name,
            icon: g.image_url ? `${BACKEND_URL}${g.image_url}` : null
        })), 
    [initialGateways]);

    // --- Calculation and Validation ---
    const { receiveAmount, exchangeRateInfo, ourReserveInfo, error } = useMemo(() => {
        if (!selectedFrom || !selectedTo || !sendAmount || parseFloat(sendAmount) <= 0 || pairs.length === 0) {
            return { receiveAmount: '', error: '', exchangeRateInfo: '', ourReserveInfo: '' };
        }

        const pair = pairs.find(p => p.from_gateway._id === selectedFrom._id && p.to_gateway._id === selectedTo._id);
        
        const rateInfo = `1 ${selectedFrom.symbol} ≈ ${pair?.exchange_rate?.toFixed(4) || 'N/A'} ${selectedTo.symbol}`;
        const reserveInfo = `Reserve: ${selectedTo.reserve.toLocaleString('en-US')} ${selectedTo.symbol}`;

        if (!pair || !pair.is_active) {
            return { receiveAmount: 'N/A', error: 'This exchange pair is currently unavailable.', exchangeRateInfo: rateInfo, ourReserveInfo: reserveInfo };
        }

        const send = parseFloat(sendAmount);
        const commission = send * (pair.commission_percentage / 100);
        const received = (send - pair.fixed_fee - commission) * pair.exchange_rate;
        
        if (received > selectedTo.reserve) return { receiveAmount: 'N/A', error: 'Not enough reserve.', exchangeRateInfo: rateInfo, ourReserveInfo: reserveInfo };
        if (send < pair.min_amount || send > pair.max_amount) return { receiveAmount: 'N/A', error: `Amount must be between ${pair.min_amount} and ${pair.max_amount}.`, exchangeRateInfo: rateInfo, ourReserveInfo: reserveInfo };
        
        return { receiveAmount: received > 0 ? received.toFixed(2) : 'N/A', error: '', exchangeRateInfo: rateInfo, ourReserveInfo: reserveInfo };
        
    }, [sendAmount, selectedFrom, selectedTo, pairs]);
    

    // --- Event Handlers (Optimized) ---
    const handleNext = useCallback(() => {
        if (step === 0) {
            if (error || !receiveAmount || receiveAmount === 'N/A') {
                return notify('error', 'Invalid Input', error || 'Please ensure all fields are correct.');
            }
            if (!isLoggedIn) return openAuthModal();
        }
        const nextStep = Math.min(step + 1, 3);
        setStep(nextStep);
        setProgressStep(Math.min(3, nextStep + 1));
    }, [step, error, receiveAmount, isLoggedIn, openAuthModal, notify]);

    const handleBack = useCallback(() => {
        const prevStep = Math.max(step - 1, 0);
        setStep(prevStep);
        setProgressStep(Math.max(1, prevStep + 1));
    }, [step]);

    const handleSubmit = useCallback(async () => {
        if (isSubmitting) return;
        const { userReceiveAccount, countryCode, userActiveNumber, userTransactionId } = userInput;
        if (!userReceiveAccount || !userActiveNumber || !userTransactionId) {
            return notify('error', 'Missing Information', 'Please fill all required fields.');
        }
        setIsSubmitting(true);
        const transactionData = { 
            from_gateway_id: selectedFrom._id, 
            to_gateway_id: selectedTo._id, 
            amount_sent: parseFloat(sendAmount), 
            userReceiveAccount, countryCode, userActiveNumber, userTransactionId 
        };
        try {
            const response = await apiClient.post('/transactions', transactionData);
            setFinalTransaction(response.data.transaction);
            setStep(3);
            setProgressStep(3);
        } catch (err) {
            notify('error', 'Transaction Failed', err.response?.data?.message || 'An unknown error occurred.');
        } finally {
            setIsSubmitting(false);
        }
    }, [isSubmitting, userInput, selectedFrom, selectedTo, sendAmount, notify]);

    const handleCopyExchangeId = useCallback(() => {
        if (finalTransaction?.exchange_id) {
            navigator.clipboard.writeText(finalTransaction.exchange_id)
                .then(() => message.success('Exchange ID Copied!'))
                .catch(() => message.error('Failed to copy.'));
        }
    }, [finalTransaction]);

    const resetCalculator = useCallback(() => {
        setStep(0);
        setProgressStep(1);
        setSendAmount('100');
        setActivePreset(null);
        setUserInput({ userReceiveAccount: '', userActiveNumber: '', userTransactionId: '', countryCode: '+880' });
        if (initialGateways.length > 1) {
            setSelectedFrom(initialGateways[0]);
            setSelectedTo(initialGateways[1]);
        }
    }, [initialGateways]);


    const renderStepContent = () => {
        switch (step) {
            case 0:
                return (
                    <>
                        <div className="form-grid">
                            <div className="form-group">
                                <label>You Send</label>
                                <div className="input-group">
                                    <Select options={gatewayOptions} value={gatewayOptions.find(opt => opt.value._id === selectedFrom?._id)} onChange={selectedOption => setSelectedFrom(selectedOption.value)} components={{ Option: CustomSelectOption, SingleValue: CustomSingleValue }} classNamePrefix="crystal-select" />
                                    <Input ref={inputRef} type="number" value={sendAmount} onChange={e => { setSendAmount(e.target.value); setActivePreset(null); }} className="crystal-input" />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>You Receive</label>
                                <div className="input-group">
                                    <Select options={gatewayOptions} value={gatewayOptions.find(opt => opt.value._id === selectedTo?._id)} onChange={selectedOption => setSelectedTo(selectedOption.value)} components={{ Option: CustomSelectOption, SingleValue: CustomSingleValue }} classNamePrefix="crystal-select" />
                                    <Input value={receiveAmount} readOnly className="crystal-input" placeholder="0.00" />
                                </div>
                            </div>
                        </div>
                        <div className="quick-presets">
                            {quickPresets.map(p => <button key={p} className={`preset-btn ${activePreset === p ? 'active' : ''}`} onClick={() => {setSendAmount(String(p)); setActivePreset(p);}}>{p}</button>)}
                        </div>
                        <div className="info-bar">
                            <span>{exchangeRateInfo || '...'}</span>
                            <span>{ourReserveInfo || '...'}</span>
                        </div>
                        {error && <Alert message={error} type="error" showIcon style={{marginTop: '16px', background: 'var(--surface-glass)', border: '1px solid var(--border-glass)', color:'var(--text-primarys)'}} />}
                        <Button className="cta-button" onClick={handleNext} disabled={!!error || !receiveAmount || receiveAmount === 'N/A'}>Exchange</Button>
                    </>
                );
            case 1:
                return (
                     <>
                        <div className="order-summary">
                            <p><span>Payment To:</span><strong className="display-value-accent">{selectedFrom?.our_account_details || 'N/A'}</strong></p>
                        </div>
                        <div className="form-group"><label>Your Receiving Account</label><Input className="crystal-input" type="text" value={userInput.userReceiveAccount} onChange={e => setUserInput(prev => ({ ...prev, userReceiveAccount: e.target.value }))} placeholder={`e.g., Your ${selectedTo?.name} account`} /></div>
                        <div className="form-group"><label>Your Contact Number</label><Input className="crystal-input" addonBefore={userInput.countryCode} type="tel" value={userInput.userActiveNumber} onChange={e => setUserInput(prev => ({ ...prev, userActiveNumber: e.target.value }))} placeholder="1xxxxxxxxx" /></div>
                        <div className="form-group"><label>Your Payment Transaction ID</label><Input className="crystal-input" type="text" value={userInput.userTransactionId} onChange={e => setUserInput(prev => ({ ...prev, userTransactionId: e.target.value }))} placeholder="e.g., TXN12345ABC" /></div>
                        <div className="action-buttons"><Button className="back-button" onClick={handleBack}>Back</Button><Button className="cta-button" onClick={handleNext}>Continue</Button></div>
                    </>
                );
            case 2:
                return (
                    <>
                        <div className="order-summary">
                            <p><span>You Send:</span> <strong>{sendAmount} {selectedFrom?.symbol}</strong></p>
                            <p><span>You Receive:</span> <strong>{receiveAmount} {selectedTo?.symbol}</strong></p>
                            <p><span>Receiving Account:</span> <strong>{userInput.userReceiveAccount}</strong></p>
                            <p><span>Contact Number:</span> <strong>{userInput.countryCode}{userInput.userActiveNumber}</strong></p>
                            <p><span>Payment Tx ID:</span> <strong>{userInput.userTransactionId}</strong></p>
                        </div>
                        <Alert message="First send payment to our account, then click Confirm Order." type="warning" showIcon style={{marginTop: '16px', background: 'var(--surface-glass)', border: '1px solid var(--border-glass)', color:'var(--text-primarys)'}}/>
                        <div className="action-buttons"><Button className="back-button" onClick={handleBack}>Back</Button><Button className="cta-button" onClick={handleSubmit} loading={isSubmitting}>Confirm Order</Button></div>
                    </>
                );
            case 3:
                return (
                    <div className="holographic-receipt">
                        <Title level={4}>Transaction Submitted!</Title>
                        <Paragraph>Your transaction is submitted. Please wait for admin approval.</Paragraph>
                        <div className="qr-code-container">{finalTransaction && <QRCodeCanvas value={finalTransaction.exchange_id || 'N/A'} size={128} />}</div>
                        <Text strong copyable={{text: finalTransaction?.exchange_id, onCopy: handleCopyExchangeId}}>ID: {finalTransaction?.exchange_id}</Text>
                        <Button className="cta-button" onClick={resetCalculator}>Start New Exchange</Button>
                    </div>
                );
            default: return null;
        }
    };
    
    // --- 최종 렌더링 ---
    if (!isClientLoaded || !selectedFrom || !selectedTo) {
    return (
        <div className="crystal-core-container initial-loading">
            {/* --- **চূড়ান্ত সমাধান:** Spin-কে div দিয়ে র‍্যাপ করা --- */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                <Spin size="large" />
                <p>Initializing Calculator...</p>
            </div>
        </div>
    );
}

    return (
        <div className="crystal-core-container">
            <div className="crystal-core-module">
                <div className="crystal-steps-indicator" role="progressbar" aria-valuenow={progressStep}>
                    <div className="step-path-background"></div>
                    <div className="step-path-progress" style={{ width: `${((progressStep - 1) / 2) * 100}%` }}></div>
                    <div className={`crystal-orb ${step >= 0 ? 'active' : ''}`}><span>1</span></div>
                    <div className={`crystal-orb ${step >= 1 ? 'active' : ''}`}><span>2</span></div>
                    <div className={`crystal-orb ${step >= 2 ? 'active' : ''}`}><span>3</span></div>
                </div>
                <div className="steps-content-wrapper">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={step}
                            initial={{ opacity: 0, x: 30 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -30 }}
                            transition={{ duration: 0.4, type: 'spring', stiffness: 100, damping: 20 }}
                        >
                            <div className="step-content">
                                {renderStepContent()}
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
};

export default ExchangeCalculator;