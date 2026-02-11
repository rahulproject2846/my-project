// src/pages/ExchangeEngine.js (v4.2 - Final Fix for Initialization Error)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Tabs, Typography, Row, Col, Card, Statistic, message, Spin, Button, Table, Modal, Form,
    Input, Switch, InputNumber, Select, Popconfirm, Tag, Avatar, Tooltip, Space, Alert, Upload,
    notification, Progress, List
} from 'antd';
import {
    BankOutlined, SwapOutlined, BarChartOutlined, WarningOutlined, PlusOutlined,
    EditOutlined, DeleteOutlined, ShareAltOutlined, DragOutlined, UploadOutlined,
    CopyOutlined, PauseCircleOutlined, PlayCircleOutlined, SaveOutlined, InfoCircleOutlined,
    SearchOutlined, FireOutlined, ThunderboltOutlined, AppstoreAddOutlined
} from '@ant-design/icons';
import ReactFlow, { MiniMap, Controls, Background, isNode } from 'react-flow-renderer';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, BarChart as RechartsBarChart, Bar, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import apiClient from '../services/apiClient';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { Search } = Input;
const { TabPane } = Tabs;

// --- Helper Components ---
const StatCard = ({ icon, title, value, loading, tooltip }) => (
    <Card className="stat-card">
        <Spin spinning={loading}>
            <Statistic title={title} value={value} prefix={icon} />
        </Spin>
        {tooltip && <Tooltip title={tooltip}><InfoCircleOutlined style={{ position: 'absolute', top: 12, right: 12 }} /></Tooltip>}
    </Card>
);

// --- React 18 Strict Mode-এর জন্য Droppable Wrapper ---
const StrictModeDroppable = ({ children, ...props }) => {
    const [enabled, setEnabled] = useState(false);
    useEffect(() => {
        const animation = requestAnimationFrame(() => setEnabled(true));
        return () => {
            cancelAnimationFrame(animation);
            setEnabled(false);
        };
    }, []);
    if (!enabled) {
        return null;
    }
    return <Droppable {...props}>{children}</Droppable>;
};

// --- Draggable Body Row Component (Table-এর জন্য) ---
const DraggableBodyRow = ({ index, className, style, ...restProps }) => {
    return (
        <Draggable draggableId={String(restProps['data-row-key'])} index={index} key={restProps['data-row-key']}>
            {(provided, snapshot) => (
                <tr
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    style={{
                        ...style,
                        ...provided.draggableProps.style,
                        backgroundColor: snapshot.isDragging ? '#e6f7ff' : '',
                    }}
                    className={`${className}${snapshot.isDragging ? ' drag-active' : ''}`}
                    {...restProps}
                />
            )}
        </Draggable>
    );
};


const ExchangeEngine = () => {
    // --- STATE MANAGEMENT ---
    const [gateways, setGateways] = useState([]);
    const [pairs, setPairs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isGatewayModalVisible, setIsGatewayModalVisible] = useState(false);
    const [editingGateway, setEditingGateway] = useState(null);
    const [gatewayForm] = Form.useForm();
    const [isPairModalVisible, setIsPairModalVisible] = useState(false);
    const [editingPair, setEditingPair] = useState(null);
    const [pairForm] = Form.useForm();
    const [profitPreview, setProfitPreview] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [isOrderChanged, setIsOrderChanged] = useState(false);
    const [gatewaySearchText, setGatewaySearchText] = useState('');
    const [pairSearchText, setPairSearchText] = useState('');
    const [gatewayFilterStatus, setGatewayFilterStatus] = useState('all');
    const [pairFilterStatus, setPairFilterStatus] = useState('all');
    const [isSuggestionModalVisible, setIsSuggestionModalVisible] = useState(false);
    const [isRebalanceModalVisible, setIsRebalanceModalVisible] = useState(false);

    // --- নতুন স্টেট ---
    const [reserveSummary, setReserveSummary] = useState([]);
    const [selectedElement, setSelectedElement] = useState(null); // Network Visualization-এর জন্য

    // --- UTILITIES ---
    const showNotification = useCallback((type, msg, desc) => { notification[type]({ message: msg, description: desc, placement: 'topRight' }); }, []);
    const handleApiCall = useCallback(async (apiFunc, successMsg, errorMsg) => {
        try {
            const res = await apiFunc();
            showNotification('success', successMsg, '');
            return res;
        } catch (err) {
            const msg = err.response?.data?.message || errorMsg;
            showNotification('error', 'Operation Failed', msg);
            throw err;
        }
    }, [showNotification]);
    
    // --- PROFIT CALCULATION ---
    const handleProfitCalc = useCallback(() => {
        const values = pairForm.getFieldsValue();
        const { send_amount, commission_percentage, fixed_fee } = values;
        const parsedAmount = parseFloat(send_amount) || 100;
        const parsedCommission = parseFloat(commission_percentage) || 0;
        const parsedFixed = parseFloat(fixed_fee) || 0;
        if (isNaN(parsedAmount) || isNaN(parsedCommission) || isNaN(parsedFixed)) {
            setProfitPreview(0);
            return;
        }
        const calculatedProfit = (parsedAmount * (parsedCommission / 100)) + parsedFixed;
        setProfitPreview(calculatedProfit);
    }, [pairForm]);

    // --- DATA FETCHING ---
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [gatewaysRes, pairsRes, summaryRes] = await Promise.all([
                handleApiCall(() => apiClient.get('/gateways/admin/all-gateways'), 'Gateways loaded.', 'Failed to fetch gateways.'),
                handleApiCall(() => apiClient.get('/gateways/admin/all-pairs'), 'Pairs loaded.', 'Failed to fetch pairs.'),
                handleApiCall(() => apiClient.get('/gateways/admin/reserve-summary'), 'Reserve summary loaded.', 'Failed to fetch reserve summary.'), // নতুন API কল
            ]);
            setGateways(gatewaysRes.data.sort((a, b) => (a.priority || 0) - (b.priority || 0)) || []);
            setPairs(pairsRes.data || []);
            setReserveSummary(summaryRes.data || []); // নতুন স্টেট আপডেট
            setIsOrderChanged(false);
        } catch (error) {
            // Error is handled by handleApiCall
        } finally {
            setLoading(false);
        }
    }, [handleApiCall]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // --- DATA ANALYSIS ---
    const engineStats = useMemo(() => {
        if (gateways.length === 0 && pairs.length === 0) return { activeGateways: 0, activePairs: 0, lowReserveGateways: [], mostProfitablePair: null };
        const activeGateways = gateways.filter(g => g.is_active).length;
        const activePairs = pairs.filter(p => p.is_active).length;
        const lowReserveGateways = gateways.filter(g => g.is_active && g.reserve < (g.low_reserve_threshold || 1000));
        const pairProfits = pairs.map(p => ({
            name: `${p.from_gateway?.symbol || 'N/A'} → ${p.to_gateway?.symbol || 'N/A'}`,
            profit: ((p.commission_percentage || 0) / 100) * 1000 + (p.fixed_fee || 0)
        })).sort((a,b) => b.profit - a.profit);
        const mostProfitablePair = pairProfits.length > 0 ? pairProfits[0] : null;
        return { activeGateways, activePairs, lowReserveGateways, mostProfitablePair };
    }, [gateways, pairs]);

    // --- GATEWAY & PAIR MANAGEMENT LOGIC ---
    const showGatewayModal = useCallback((gateway = null, isCloning = false) => {
        if (isCloning) {
            const { _id, ...clonedData } = gateway;
            setEditingGateway(null);
            gatewayForm.setFieldsValue({ ...clonedData, name: `${gateway.name} (Copy)`, symbol: `${gateway.symbol}_COPY`, image_url: gateway.image_url, our_account: gateway.our_account_details });
        } else {
            setEditingGateway(gateway);
            const initialValues = gateway 
                ? { ...gateway, our_account: gateway.our_account_details } 
                : { is_active: true, can_send: true, can_receive: true, type: 'E-Wallet', reserve: 0, low_reserve_threshold: 1000 };
            gatewayForm.setFieldsValue(initialValues);
        }
        setIsGatewayModalVisible(true);
    }, [gatewayForm]);

    const handleGatewaySubmit = useCallback(async (values) => {
        const payload = { ...values, our_account_details: values.our_account, low_reserve_threshold: values.low_reserve_threshold || 0 };
        delete payload.our_account;
        const apiCall = editingGateway ? () => apiClient.put(`/gateways/admin/gateways/${editingGateway._id}`, payload) : () => apiClient.post('/gateways/admin/gateways', payload);
        await handleApiCall(apiCall, `Gateway ${editingGateway ? 'updated' : 'added'}!`, `Failed to ${editingGateway ? 'update' : 'add'} gateway.`);
        setIsGatewayModalVisible(false);
        fetchData();
    }, [editingGateway, handleApiCall, fetchData]);

    const handleDeleteGateway = useCallback(async (id) => {
        await handleApiCall(() => apiClient.delete(`/gateways/admin/gateways/${id}`), 'Gateway deleted!', 'Failed to delete gateway.');
        fetchData();
    }, [handleApiCall, fetchData]);

    // --- onGatewayDragEnd ফাংশনটি আপডেট করা হয়েছে ---
    const onGatewayDragEnd = useCallback((result) => {
        if (!result.destination) return;

        // Get the current state of gateways and apply filtering/sorting logic here
        // to ensure we're working with the most up-to-date displayed list.
        const currentFilteredGateways = gateways.filter(g =>
            (gatewaySearchText ? g.name.toLowerCase().includes(gatewaySearchText.toLowerCase()) || g.symbol.toLowerCase().includes(gatewaySearchText.toLowerCase()) : true) &&
            (gatewayFilterStatus === 'all' ? true : (gatewayFilterStatus === 'active' ? g.is_active : !g.is_active))
        ).sort((a, b) => (a.priority || 0) - (b.priority || 0)); // Ensure it's sorted

        const reorderedFilteredItems = Array.from(currentFilteredGateways);
        const [movedItem] = reorderedFilteredItems.splice(result.source.index, 1);
        reorderedFilteredItems.splice(result.destination.index, 0, movedItem);

        // Update the priorities in the *original* gateways array based on the new order
        const newGateways = gateways.map(g => {
            const foundInReordered = reorderedFilteredItems.find(item => item._id === g._id);
            if (foundInReordered) {
                return { ...g, priority: reorderedFilteredItems.indexOf(foundInReordered) };
            }
            return g;
        }).sort((a, b) => (a.priority || 0) - (b.priority || 0)); // Final sort for the main state

        setGateways(newGateways);
        setIsOrderChanged(true);
    }, [gateways, gatewaySearchText, gatewayFilterStatus, setGateways]); // Dependencies updated

    const handleSaveOrder = useCallback(async () => {
        const priorities = gateways.map((item, index) => ({ id: item._id, priority: index }));
        await handleApiCall(() => apiClient.post('/gateways/admin/update-priorities', { priorities }), 'Gateway order saved!', 'Failed to save order.');
        setIsOrderChanged(false);
        fetchData();
    }, [gateways, handleApiCall, fetchData]);
    
    const handleToggleGateway = useCallback(async (gatewayId, currentStatus) => {
        const action = currentStatus ? 'suspend' : 'resume';
        await handleApiCall(() => apiClient.post(`/gateways/admin/gateways/${gatewayId}/${action}`), `Gateway ${action}ed.`, `Failed to ${action} gateway.`);
        fetchData();
    }, [handleApiCall, fetchData]);

    const showPairModal = useCallback((pair = null, isCloning = false) => {
        setEditingPair(isCloning ? null : pair);
        const initialValues = isCloning 
            ? { ...pair, exchange_rate: pair.exchange_rate, create_reverse: false } 
            : (pair || { is_active: true, commission_percentage: 0, fixed_fee: 0, exchange_rate: 1, min_amount: 10, max_amount: 10000, auto_disable_on_low_reserve: false });
        if(isCloning) delete initialValues._id;
        pairForm.setFieldsValue(initialValues);
        handleProfitCalc();
        setIsPairModalVisible(true);
    }, [pairForm, handleProfitCalc]);

    const handlePairSubmit = useCallback(async (values) => {
        const payload = { ...values };
        const apiCall = editingPair
            ? () => apiClient.put(`/gateways/admin/pairs/${editingPair._id}`, payload)
            : () => apiClient.post('/gateways/admin/pairs', payload);
        
        await handleApiCall(apiCall, `Pair ${editingPair ? 'updated' : 'added'}!`, `Failed to ${editingPair ? 'update' : 'add'} pair.`);
        setIsPairModalVisible(false);
        fetchData();
    }, [editingPair, handleApiCall, fetchData]);

    const handleDeletePair = useCallback(async (id) => {
        await handleApiCall(() => apiClient.delete(`/gateways/admin/pairs/${id}`), 'Pair deleted!', 'Failed to delete pair.');
        fetchData();
    }, [handleApiCall, fetchData]);

    // --- REACT FLOW NETWORK VISUALIZATION ---
    const networkElements = useMemo(() => {
        const getProfitColor = (profit) => {
            if (profit > 100) return '#52c41a';
            if (profit > 20) return '#1890ff';
            return '#f5222d';
        };
        const nodes = gateways.map(g => ({
            id: g._id,
            data: { label: `${g.name} (${g.symbol})` },
            position: { x: Math.random() * 400, y: Math.random() * 300 },
            style: { background: g.is_active ? '#e6ffed' : '#fff1f0', border: '1px solid', borderColor: g.is_active ? '#52c41a' : '#f5222d' }
        }));
        const edges = pairs.filter(p => p.is_active).map(p => {
            const profit = ((p.commission_percentage || 0) / 100) * 1000 + (p.fixed_fee || 0);
            return {
                id: `e${p.from_gateway?._id}-${p.to_gateway?._id}-${p._id}`,
                source: p.from_gateway?._id, target: p.to_gateway?._id, label: `${p.exchange_rate}`, animated: true,
                style: { stroke: getProfitColor(profit), strokeWidth: 2 },
                labelStyle: { fill: getProfitColor(profit), fontWeight: 700 },
            }
        });
        return [...nodes, ...edges];
    }, [gateways, pairs]);

    const handleFlowElementClick = useCallback((event, element) => {
        if (isNode(element)) {
            const gateway = gateways.find(g => g._id === element.id);
            if (gateway) showGatewayModal(gateway);
        } else {
            const pairId = element.id.split('-')[2];
            const pair = pairs.find(p => p._id === pairId);
            if (pair) showPairModal(pair);
        }
    }, [gateways, pairs, showGatewayModal, showPairModal]);

    // --- TABLE DEFINITIONS & FILTERING ---
    const baseImageUrl = useMemo(() => apiClient.defaults.baseURL ? apiClient.defaults.baseURL.replace('/api', '') : 'http://localhost:5000', []);
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';
    const filteredGateways = useMemo(() => gateways.filter(g => 
        (gatewaySearchText ? g.name.toLowerCase().includes(gatewaySearchText.toLowerCase()) || g.symbol.toLowerCase().includes(gatewaySearchText.toLowerCase()) : true) &&
        (gatewayFilterStatus === 'all' ? true : (gatewayFilterStatus === 'active' ? g.is_active : !g.is_active))
    ), [gateways, gatewaySearchText, gatewayFilterStatus]);

    const filteredPairs = useMemo(() => pairs.filter(p => 
        (pairSearchText ? (p.from_gateway?.name || '').toLowerCase().includes(pairSearchText.toLowerCase()) || (p.to_gateway?.name || '').toLowerCase().includes(pairSearchText.toLowerCase()) : true) &&
        (pairFilterStatus === 'all' ? true : (pairFilterStatus === 'active' ? p.is_active : !p.is_active))
    ), [pairs, pairSearchText, pairFilterStatus]);

    const gatewayColumns = useMemo(() => [
        { key: 'drag', width: 30, render: () => <DragOutlined style={{cursor: 'grab'}}/> },
        { title: 'Name', dataIndex: 'name', render: (text, record) => <Space><Avatar src={`${baseImageUrl}${record.image_url}`} />{text}</Space>, sorter: (a, b) => a.name.localeCompare(b.name) },
        { title: 'Reserve', dataIndex: 'reserve', render: (val, record) => <Text type={val < record.low_reserve_threshold ? 'danger' : 'success'}>{val?.toFixed(2)}</Text>, sorter: (a, b) => a.reserve - b.reserve },
        { title: 'Health Score', key: 'health', render: (record) => {
            const score = (record.reserve > 50000 ? 50 : 20) + (record.is_active ? 40 : 0) + (pairs.filter(p => p.from_gateway?._id === record._id || p.to_gateway?._id === record._id).length * 2);
            let color = '#52c41a'; if (score < 70) color = '#faad14'; if (score < 40) color = '#f5222d';
            return <Tooltip title={`Calculated based on reserve, activity, and pair count.`}><Progress percent={Math.min(score, 100)} strokeColor={color} size="small" /></Tooltip>;
        }},
        { title: 'Actions', key: 'action', render: (_, record) => (
            <Space size="small">
                <Tooltip title="Edit"><Button icon={<EditOutlined />} size="small" onClick={() => showGatewayModal(record)}/></Tooltip>
                <Tooltip title="Clone"><Button icon={<CopyOutlined />} size="small" onClick={() => showGatewayModal(record, true)}/></Tooltip>
                <Popconfirm title={`This will ${record.is_active ? 'deactivate' : 'activate'} this gateway and ALL its pairs. Sure?`} onConfirm={() => handleToggleGateway(record._id, record.is_active)}>
                    <Button icon={record.is_active ? <PauseCircleOutlined /> : <PlayCircleOutlined />} size="small"/>
                </Popconfirm>
                <Popconfirm title="Delete this gateway?" onConfirm={() => handleDeleteGateway(record._id)}><Button icon={<DeleteOutlined/>} danger size="small"/></Popconfirm>
            </Space>
        )},
    ], [gateways, pairs, baseImageUrl, showGatewayModal, handleDeleteGateway, handleToggleGateway]);

    const pairColumns = useMemo(() => [
        { title: 'From', dataIndex: ['from_gateway', 'name'], render: (name, record) => <Space><Avatar size="small" src={`${baseImageUrl}${record.from_gateway.image_url}`}/>{name}</Space> },
        { title: 'To', dataIndex: ['to_gateway', 'name'], render: (name, record) => <Space><Avatar size="small" src={`${baseImageUrl}${record.to_gateway.image_url}`}/>{name}</Space> },
        { title: 'Rate', dataIndex: 'exchange_rate' },
        { title: 'Commission', dataIndex: 'commission_percentage', render: val => `${val}%` },
        { title: 'Status', dataIndex: 'is_active', render: active => <Tag color={active ? 'green' : 'red'}>{active ? 'Yes' : 'No'}</Tag> },
        { title: 'Actions', key: 'action', render: (_, record) => (
            <Space size="small">
                <Tooltip title="Edit"><Button icon={<EditOutlined />} size="small" onClick={() => showPairModal(record)}/></Tooltip>
                <Popconfirm title="Delete this pair?" onConfirm={() => handleDeletePair(record._id)}><Button icon={<DeleteOutlined/>} danger size="small"/></Popconfirm>
            </Space>
        )},
    ], [baseImageUrl, showPairModal, handleDeletePair]);
    
    // --- UPLOAD LOGIC ---
    const uploadProps = {
        name: 'image',
        action: `${apiClient.defaults.baseURL}/upload`,
        headers: { authorization: `Bearer ${localStorage.getItem('token')}` },
        showUploadList: false,
        beforeUpload: file => {
            const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
            if (!isJpgOrPng) message.error('You can only upload JPG/PNG file!');
            const isLt2M = file.size / 1024 / 1024 < 2;
            if (!isLt2M) message.error('Image must smaller than 2MB!');
            return isJpgOrPng && isLt2M;
        },
        onChange: info => {
            if (info.file.status === 'uploading') setUploading(true);
            if (info.file.status === 'done') {
                setUploading(false);
                gatewayForm.setFieldsValue({ image_url: info.file.response.url });
                message.success(`${info.file.name} uploaded successfully.`);
            } else if (info.file.status === 'error') {
                setUploading(false);
                message.error(`${info.file.name} upload failed.`);
            }
        },
    };

    // --- ডেমো ডেটা এবং ফাংশন ---
    const dummySuggestions = [
        "Create 'Nagad -> USDT' pair. High demand observed from transaction logs.",
        "Consider increasing the rate for 'SKRILL -> BKASH' by 0.5% due to its low reserve and high traffic.",
        "Users are frequently attempting to exchange from 'BTC'. Add more 'BTC' pairs to capture this market."
    ];
    const dummyRebalanceSuggestion = "Move 10,000 BDT from Nagad (Reserve: 500,000) to BKASH (Reserve: 8,000) to maintain liquidity and reduce transaction failures.";

    return (
        <div style={{ padding: '24px' }}>
            <Title level={2}>💸 Intelligent Treasury & Exchange Engine</Title>
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} md={6}><StatCard icon={<BankOutlined />} title="Active Gateways" value={engineStats.activeGateways} loading={loading} /></Col>
                <Col xs={24} md={6}><StatCard icon={<SwapOutlined />} title="Active Pairs" value={engineStats.activePairs} loading={loading} /></Col>
                <Col xs={24} md={6}><StatCard icon={<BarChartOutlined />} title="Most Profitable Pair" value={engineStats.mostProfitablePair?.name || 'N/A'} loading={loading} /></Col>
                <Col xs={24} md={6}><Card><Alert message="Low Reserve Gateways" description={engineStats.lowReserveGateways.length > 0 ? engineStats.lowReserveGateways.map(g => g.symbol).join(', ') : "All reserves healthy."} type={engineStats.lowReserveGateways.length > 0 ? 'warning' : 'success'} showIcon /></Card></Col>
            </Row>

            <Card>
                <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 16}}>
                    <Space>
                        <Button type="primary" icon={<PlusOutlined />} onClick={() => showGatewayModal()}>New Gateway</Button>
                        <Button icon={<PlusOutlined />} onClick={() => showPairModal()}>New Pair</Button>
                        <Button icon={<FireOutlined />} onClick={() => setIsSuggestionModalVisible(true)}>AI Pair Suggestions</Button>
                    </Space>
                </div>
                
                {engineStats.lowReserveGateways.length > 0 && (
                    <Alert
                        message="Low Reserve Warning!"
                        description={<ul>{engineStats.lowReserveGateways.map(g => <li key={g._id}>Gateway <strong>{g.name}</strong> has a low reserve: {g.reserve.toFixed(2)} (Threshold: {g.low_reserve_threshold.toFixed(2)})</li>)}</ul>}
                        type="warning" showIcon style={{ marginBottom: 16 }}
                        action={ <Button size="small" type="primary" onClick={() => setIsRebalanceModalVisible(true)}>Quick Rebalance</Button> }
                    />
                )}
                
                <Tabs defaultActiveKey="1">
                    <TabPane tab={<><BankOutlined /> Gateway Management</>} key="1">
                        {isOrderChanged && <Alert message="Gateway order has changed. Remember to save changes!" type="info" showIcon action={<Button size="small" type="primary" icon={<SaveOutlined />} onClick={handleSaveOrder}>Save Order</Button>} style={{ marginBottom: 16 }} />}
                        <DragDropContext onDragEnd={onGatewayDragEnd}>
                            <StrictModeDroppable droppableId="gateways-droppable">
                                {(provided) => (
                                    <Table
                                        dataSource={filteredGateways}
                                        columns={gatewayColumns}
                                        rowKey="_id"
                                        pagination={false}
                                        components={{
                                            body: {
                                                wrapper: (props) => <tbody ref={provided.innerRef} {...provided.droppableProps} {...props} />,
                                                row: ({ className, style, ...restProps }) => {
                                                    const index = filteredGateways.findIndex(g => g._id === restProps['data-row-key']);
                                                    if (index < 0) return null;
                                                    return (
                                                        <Draggable draggableId={restProps['data-row-key']} index={index} key={restProps['data-row-key']}>
                                                            {(provided, snapshot) => (
                                                                <tr
                                                                    ref={provided.innerRef}
                                                                    {...provided.draggableProps}
                                                                    {...provided.dragHandleProps}
                                                                    style={{
                                                                        ...style,
                                                                        backgroundColor: snapshot.isDragging ? '#e6f7ff' : '',
                                                                        ...provided.draggableProps.style,
                                                                    }}
                                                                    {...restProps}
                                                                />
                                                            )}
                                                        </Draggable>
                                                    );
                                                }
                                            }
                                        }}
                                    />
                                )}
                            </StrictModeDroppable>
                        </DragDropContext>
                    </TabPane>
                    <TabPane tab={<><SwapOutlined /> Pair Management</>} key="2">
                        <Table dataSource={filteredPairs} columns={pairColumns} rowKey="_id" pagination={{ pageSize: 10 }} />
                    </TabPane>
                    <TabPane tab={<><BarChartOutlined /> Network Visualization</>} key="3">
                        <div style={{ height: 500 }}><ReactFlow elements={networkElements}><MiniMap/><Controls/><Background/></ReactFlow></div>
                    </TabPane>
                </Tabs>
            </Card>
            
            <Modal title={editingGateway ? "Edit Gateway" : "Add New Gateway"} open={isGatewayModalVisible} onOk={gatewayForm.submit} onCancel={() => setIsGatewayModalVisible(false)}>
                <Form form={gatewayForm} layout="vertical" onFinish={handleGatewaySubmit}>
                    <Form.Item name="name" label="Gateway Name" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="symbol" label="Symbol" rules={[{ required: true }]}><Input /></Form.Item>
                    <Form.Item name="type" label="Type" rules={[{ required: true }]}><Select><Option value="E-Wallet">E-Wallet</Option><Option value="Bank">Bank</Option><Option value="Crypto">Crypto</Option><Option value="Mobile Banking">Mobile Banking</Option></Select></Form.Item>
                    <Form.Item label="Icon"><Upload {...uploadProps}><Button icon={<UploadOutlined />}>Upload</Button></Upload></Form.Item>
                    <Form.Item name="image_url" hidden><Input /></Form.Item>
                    <Form.Item name="reserve" label="Reserve"><InputNumber style={{width: '100%'}} /></Form.Item>
                    <Form.Item name="low_reserve_threshold" label="Low Reserve Threshold"><InputNumber style={{width: '100%'}} /></Form.Item>
                    <Form.Item name="our_account" label="Our Account Details"><Input.TextArea rows={4} /></Form.Item>
                    <Row gutter={16}>
                        <Col span={8}><Form.Item name="is_active" label="Active" valuePropName="checked"><Switch/></Form.Item></Col>
                        <Col span={8}><Form.Item name="can_send" label="Can Send" valuePropName="checked"><Switch/></Form.Item></Col>
                        <Col span={8}><Form.Item name="can_receive" label="Can Receive" valuePropName="checked"><Switch/></Form.Item></Col>
                    </Row>
                </Form>
            </Modal>

            <Modal title={editingPair ? 'Edit Pair' : 'Add Pair'} open={isPairModalVisible} onOk={pairForm.submit} onCancel={() => setIsPairModalVisible(false)}>
                <Tabs defaultActiveKey="1">
                    <TabPane tab="Basic Settings" key="1">
                        <Form form={pairForm} layout="vertical" onFinish={handlePairSubmit} onValuesChange={handleProfitCalc}>
                            <Form.Item name="from_gateway" label="From" rules={[{required: true}]}><Select>{gateways.map(g => <Option key={g._id} value={g._id}>{g.name}</Option>)}</Select></Form.Item>
                            <Form.Item name="to_gateway" label="To" rules={[{required: true}]}><Select>{gateways.map(g => <Option key={g._id} value={g._id}>{g.name}</Option>)}</Select></Form.Item>
                            <Form.Item name="exchange_rate" label="Rate" rules={[{required: true}]}><InputNumber style={{width: '100%'}} /></Form.Item>
                            <Form.Item name="commission_percentage" label="Commission (%)" rules={[{required: true}]}><InputNumber style={{width: '100%'}} /></Form.Item>
                            <Form.Item name="fixed_fee" label="Fixed Fee" rules={[{required: true}]}><InputNumber style={{width: '100%'}} /></Form.Item>
                            <Form.Item name="send_amount" label="Test Amount"><InputNumber style={{width: '100%'}} /></Form.Item>
                            <Alert message={`Est. Profit: ${profitPreview.toFixed(2)}`} type="info" />
                            <Form.Item name="min_amount" label="Min Amount" rules={[{required: true}]}><InputNumber style={{width: '100%'}} /></Form.Item>
                            <Form.Item name="max_amount" label="Max Amount" rules={[{required: true}]}><InputNumber style={{width: '100%'}} /></Form.Item>
                            <Form.Item name="is_active" label="Active" valuePropName="checked"><Switch/></Form.Item>
                        </Form>
                    </TabPane>
                    <TabPane tab="Dynamic Pricing Rules" key="2">
                        <Alert message="DEMO: Rules set here will automatically adjust rates and commissions." type="info" showIcon />
                    </TabPane>
                </Tabs>
            </Modal>

            <Modal title="AI-Powered Pair Suggestions" open={isSuggestionModalVisible} onCancel={() => setIsSuggestionModalVisible(false)} footer={null}>
                <List
                    dataSource={dummySuggestions}
                    renderItem={item => <List.Item><List.Item.Meta avatar={<ThunderboltOutlined style={{color: 'var(--primary)'}} />} description={item}/></List.Item>}
                />
            </Modal>

            <Modal title="One-Click Liquidity Rebalance" open={isRebalanceModalVisible} onCancel={() => setIsRebalanceModalVisible(false)} onOk={() => message.success("Rebalance task initiated!")}>
                <Paragraph>{dummyRebalanceSuggestion}</Paragraph>
                <Alert message="This is a strategic suggestion. Executing will require manual fund transfer." type="warning" showIcon/>
            </Modal>
        </div>
    );
};

export default ExchangeEngine;
