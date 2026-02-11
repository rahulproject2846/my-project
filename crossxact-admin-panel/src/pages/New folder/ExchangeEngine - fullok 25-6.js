// src/pages/ExchangeEngine.js (THE ULTIMATE EXCHANGE ENGINE - FINAL BULLETPROOF & ERROR-FREE VERSION)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Tabs, Typography, Row, Col, Card, Statistic, message, Spin, Button, Table, Modal, Form,
    Input, Switch, InputNumber, Select, Popconfirm, Tag, Avatar, Tooltip, Space, Alert, Upload,
    notification
} from 'antd';
import {
    BankOutlined, SwapOutlined, BarChartOutlined, WarningOutlined, PlusOutlined,
    EditOutlined, DeleteOutlined, ShareAltOutlined, DragOutlined, UploadOutlined,
    CopyOutlined, PauseCircleOutlined, PlayCircleOutlined, SaveOutlined, InfoCircleOutlined,
    SearchOutlined
} from '@ant-design/icons';
import ReactFlow, { MiniMap, Controls, Background } from 'react-flow-renderer';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import apiClient from '../services/apiClient'; // Ensure apiClient is correctly configured

const { Title, Text } = Typography;
const { Option } = Select;
const { Search } = Input;

// Helper Components
const StatCard = ({ icon, title, value, loading, tooltip }) => (
    <Card className="stat-card">
        <Spin spinning={loading}>
            <Statistic title={title} value={value} prefix={icon} />
        </Spin>
        {tooltip && <Tooltip title={tooltip}><InfoCircleOutlined style={{ position: 'absolute', top: 12, right: 12 }} /></Tooltip>}
    </Card>
);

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


    // --- UTILITIES & ERROR HANDLING ---
    const showNotification = useCallback((type, message, description) => {
        notification[type]({
            message,
            description,
            placement: 'topRight',
        });
    }, []);

    const handleApiCall = useCallback(async (apiFunction, successMsg, errorMsg) => {
        try {
            const response = await apiFunction();
            showNotification('success', successMsg, '');
            return response;
        } catch (error) {
            const msg = error.response?.data?.message || errorMsg || 'An unexpected error occurred.';
            showNotification('error', 'Operation Failed', msg);
            throw error;
        }
    }, [showNotification]);

    // --- PROFIT CALCULATION (Moved up for proper initialization) ---
    const handleProfitCalc = useCallback((amount, commission, fixed) => {
        const parsedAmount = parseFloat(amount);
        const parsedCommission = parseFloat(commission);
        const parsedFixed = parseFloat(fixed);

        if (isNaN(parsedAmount) || isNaN(parsedCommission) || isNaN(parsedFixed)) {
            setProfitPreview(0);
            return;
        }
        const calculatedProfit = (parsedAmount * (parsedCommission / 100)) + parsedFixed;
        setProfitPreview(calculatedProfit);
    }, []);

    // --- DATA FETCHING ---
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [gatewaysRes, pairsRes] = await Promise.all([
                handleApiCall(() => apiClient.get('/gateways/admin/all-gateways'), 'Gateways loaded.', 'Failed to fetch gateways.'),
                handleApiCall(() => apiClient.get('/gateways/admin/all-pairs'), 'Pairs loaded.', 'Failed to fetch pairs.')
            ]);
            setGateways(gatewaysRes.data.sort((a, b) => (a.priority || 0) - (b.priority || 0)) || []);
            setPairs(pairsRes.data || []);
            setIsOrderChanged(false);
        } catch (error) {
            // Specific error message already handled by handleApiCall,
            // this catch block can be for overall data load failure if needed
        } finally {
            setLoading(false);
        }
    }, [handleApiCall]);

    useEffect(() => {
        fetchData();
        // Socket.io Integration Placeholder (for real-time updates) - UNCOMMENT AND CONFIGURE IF BACKEND HAS SOCKET.IO
        // const socket = io('http://localhost:5000'); // Assuming your socket server
        // socket.on('gatewayUpdated', () => fetchData());
        // socket.on('pairUpdated', () => fetchData());
        // return () => { socket.disconnect(); };

        const autoRefresh = setInterval(fetchData, 300000); // 5 minutes
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); document.getElementById('gateway-search-box')?.focus(); }
            if ((e.ctrlKey || e.metaKey) && e.key === 'r') { e.preventDefault(); fetchData(); }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => { clearInterval(autoRefresh); window.removeEventListener('keydown', handleKeyDown); };
    }, [fetchData]);

    // --- DATA ANALYSIS (UPGRADED) ---
    const engineStats = useMemo(() => {
        if (gateways.length === 0 && pairs.length === 0) return { activeGateways: 0, activePairs: 0, lowReserveGateways: [], mostProfitablePair: null, totalDailyProfit: 0 };
        
        const activeGateways = gateways.filter(g => g.is_active).length;
        const activePairs = pairs.filter(p => p.is_active).length;
        
        const lowReserveGateways = gateways.filter(g => g.is_active && g.reserve < (g.low_reserve_threshold || 1000));

        const pairProfits = pairs.map(p => ({
            name: `${p.from_gateway?.symbol || 'N/A'} → ${p.to_gateway?.symbol || 'N/A'}`,
            profit: ((p.commission_percentage || 0) / 100) * (p.send_amount || 0) + (p.fixed_fee || 0)
        })).sort((a,b) => b.profit - a.profit);
        
        const mostProfitablePair = pairProfits.length > 0 ? pairProfits[0] : null;
        
        const totalDailyProfit = pairs.reduce((acc, p) => acc + (p.daily_profit || 0), 0);

        return { activeGateways, activePairs, lowReserveGateways, mostProfitablePair, totalDailyProfit };
    }, [gateways, pairs]);

    // --- GATEWAY MANAGEMENT LOGIC ---
    const showGatewayModal = useCallback((gateway = null, isCloning = false) => {
        if (isCloning) {
            const { _id, ...clonedData } = gateway;
            setEditingGateway(null);
            gatewayForm.setFieldsValue({
                ...clonedData,
                name: `${gateway.name} (Copy)`,
                symbol: `${gateway.symbol}_COPY`,
                image_url: gateway.image_url
            });
        } else {
            setEditingGateway(gateway);
            gatewayForm.setFieldsValue(gateway || { is_active: true, can_send: true, can_receive: true, type: 'E-Wallet', reserve: 0, low_reserve_threshold: 1000 });
        }
        setIsGatewayModalVisible(true);
    }, [gatewayForm]);

    const handleGatewaySubmit = useCallback(async (values) => {
        const payload = {
            ...values,
            low_reserve_threshold: values.low_reserve_threshold || 0
        };
        if (editingGateway) {
            await handleApiCall(
                () => apiClient.put(`/gateways/admin/gateways/${editingGateway._id}`, payload), // Matches backend gatewayRoutes.js
                'Gateway updated successfully!',
                'Failed to update gateway.'
            );
        } else {
            await handleApiCall(
                () => apiClient.post('/gateways/admin/gateways', payload), // Matches backend gatewayRoutes.js
                'Gateway added successfully!',
                'Failed to add gateway.'
            );
        }
        setIsGatewayModalVisible(false);
        fetchData();
    }, [editingGateway, handleApiCall, fetchData]);

    const handleDeleteGateway = useCallback(async (id) => {
        await handleApiCall(
            () => apiClient.delete(`/gateways/admin/gateways/${id}`), // Matches backend gatewayRoutes.js
            'Gateway deleted successfully!',
            'Failed to delete gateway.'
        );
        fetchData();
    }, [handleApiCall, fetchData]);

    const onGatewayDragEnd = useCallback((result) => {
        if (!result.destination) return;
        const items = Array.from(gateways);
        const [reorderedItem] = items.splice(result.source.index, 1);
        items.splice(result.destination.index, 0, reorderedItem);
        setGateways(items);
        setIsOrderChanged(true);
    }, [gateways]);

    const handleSaveOrder = useCallback(async () => {
        const priorities = gateways.map((item, index) => ({ id: item._id, priority: index }));
        await handleApiCall(
            () => apiClient.post('/gateways/admin/update-priorities', { priorities }), // Matches backend gatewayRoutes.js
            'Gateway order saved successfully!',
            'Failed to save gateway order.'
        );
        setIsOrderChanged(false);
        fetchData();
    }, [gateways, handleApiCall, fetchData]);
    
    const handleToggleGateway = useCallback(async (gatewayId, currentStatus) => {
        const action = currentStatus ? 'suspend' : 'resume';
        await handleApiCall(
            () => apiClient.post(`/gateways/admin/gateways/${gatewayId}/${action}`), // Matches backend gatewayRoutes.js
            `Gateway and all its pairs have been ${action}ed.`,
            `Failed to ${action} gateway.`
        );
        fetchData();
    }, [handleApiCall, fetchData]);

    // --- PAIR MANAGEMENT LOGIC ---
    const showPairModal = useCallback((pair = null) => {
        setEditingPair(pair);
        if (pair) {
            pairForm.setFieldsValue({
                ...pair,
                from_gateway: pair.from_gateway?._id,
                to_gateway: pair.to_gateway?._id,
            });
            handleProfitCalc(pair.send_amount, pair.commission_percentage, pair.fixed_fee);
        } else {
            pairForm.resetFields();
            setProfitPreview(0);
        }
        setIsPairModalVisible(true);
    }, [pairForm, handleProfitCalc]);

    const handlePairSubmit = useCallback(async (values) => {
        const payload = {
            ...values,
            commission_percentage: Number(values.commission_percentage),
            fixed_fee: Number(values.fixed_fee),
            min_amount: Number(values.min_amount),
            max_amount: Number(values.max_amount),
            exchange_rate: Number(values.exchange_rate),
            send_amount: Number(values.send_amount || 0)
        };

        if (editingPair) {
            await handleApiCall(
                () => apiClient.put(`/gateways/admin/pairs/${editingPair._id}`, payload), // Matches backend gatewayRoutes.js
                'Pair updated successfully!',
                'Failed to update pair.'
            );
        } else {
            await handleApiCall(
                () => apiClient.post('/gateways/admin/pairs', payload), // Matches backend gatewayRoutes.js
                'Pair added successfully!',
                'Failed to add pair.'
            );
        }
        setIsPairModalVisible(false);
        fetchData();
    }, [editingPair, handleApiCall, fetchData]);

    const handleDeletePair = useCallback(async (id) => {
        await handleApiCall(
            () => apiClient.delete(`/gateways/admin/pairs/${id}`), // Matches backend gatewayRoutes.js
            'Pair deleted successfully!',
            'Failed to delete pair.'
        );
        fetchData();
    }, [handleApiCall, fetchData]);

    // --- REACT FLOW NETWORK VISUALIZATION ---
    const networkElements = useMemo(() => {
        const nodes = gateways.map(g => ({
            id: g._id,
            data: { label: `${g.name} (${g.symbol})`, imageUrl: g.image_url, reserve: g.reserve, isActive: g.is_active },
            position: { x: Math.random() * 400, y: Math.random() * 300 },
            style: {
                backgroundColor: g.is_active ? (g.reserve < (g.low_reserve_threshold || 1000) ? '#ffe0b2' : '#e6ffe0') : '#ffe0e0',
                border: g.is_active ? '1px solid #52c41a' : '1px solid #f5222d',
                borderRadius: '5px',
                padding: '10px',
                width: '150px',
                textAlign: 'center'
            }
        }));

        const edges = pairs.filter(p => p.is_active).map(p => ({
            id: `e${p.from_gateway?._id}-${p.to_gateway?._id}-${p._id}`,
            source: p.from_gateway?._id,
            target: p.to_gateway?._id,
            label: `${p.exchange_rate} (${p.commission_percentage}% + ${p.fixed_fee} FIXED)`,
            animated: true,
            style: { stroke: '#888' }
        }));
        return [...nodes, ...edges];
    }, [gateways, pairs]);


    // --- GATEWAY TABLE COMPONENTS & LOGIC (WITH SEARCH/FILTER) ---
    const GatewayDraggableBodyRow = useCallback(({ className, style, ...restProps }) => {
        const index = gateways.findIndex(g => g._id === restProps['data-row-key']);
        return (
            <Draggable draggableId={restProps['data-row-key']} index={index}>
                {(provided, snapshot) => (
                    <tr
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        style={{
                            ...style,
                            ...provided.draggableProps.style,
                            backgroundColor: snapshot.isDragging ? '#e6f7ff' : 'inherit',
                        }}
                        className={className}
                        {...restProps}
                    />
                )}
            </Draggable>
        );
    }, [gateways]);

    const filteredGateways = useMemo(() => {
        return gateways.filter(g => {
            const matchesSearch = gatewaySearchText ?
                g.name.toLowerCase().includes(gatewaySearchText.toLowerCase()) ||
                g.symbol.toLowerCase().includes(gatewaySearchText.toLowerCase())
                : true;
            const matchesStatus = gatewayFilterStatus === 'all' ? true :
                                  (gatewayFilterStatus === 'active' ? g.is_active : !g.is_active);
            return matchesSearch && matchesStatus;
        });
    }, [gateways, gatewaySearchText, gatewayFilterStatus]);

    // Determine the base URL for images. If apiClient.defaults.baseURL is 'http://localhost:5000/api',
    // then image path should be 'http://localhost:5000' + image_url.
    const baseImageUrl = useMemo(() => {
        if (apiClient.defaults.baseURL) {
            return apiClient.defaults.baseURL.replace('/api', '');
        }
        return 'http://localhost:5000'; // Fallback
    }, []);

    const gatewayColumns = useMemo(() => [
        { key: 'drag', width: 30, render: () => <DragOutlined style={{cursor: 'grab'}}/> },
        {
            title: 'Name',
            dataIndex: 'name',
            render: (text, record) => (
                <Space>
                    {/* Currency picture fix: Use derived baseImageUrl */}
                    <Avatar src={record.image_url && `${baseImageUrl}${record.image_url}`} icon={<BankOutlined />} />
                    {text}
                </Space>
            ),
            sorter: (a, b) => a.name.localeCompare(b.name)
        },
        { title: 'Symbol', dataIndex: 'symbol', sorter: (a, b) => a.symbol.localeCompare(b.symbol) },
        { title: 'Type', dataIndex: 'type', filters: [...new Set(gateways.map(g => g.type))].map(type => ({ text: type, value: type })), onFilter: (value, record) => record.type === value },
        { title: 'Reserve', dataIndex: 'reserve', render: (val, record) => <Text type={val < (record.low_reserve_threshold || 0) ? 'danger' : 'success'}>{val?.toFixed(2)}</Text>, sorter: (a, b) => a.reserve - b.reserve },
        { title: 'Threshold', dataIndex: 'low_reserve_threshold', render: val => val || 'N/A' },
        { title: 'Status', dataIndex: 'is_active', render: active => <Tag color={active ? 'green' : 'red'}>{active ? 'Active' : 'Inactive'}</Tag>, filters: [{ text: 'Active', value: true }, { text: 'Inactive', value: false }], onFilter: (value, record) => record.is_active === value },
        { title: 'Can Send', dataIndex: 'can_send', render: can => <Tag color={can ? 'blue' : 'default'}>{can ? 'Yes' : 'No'}</Tag> },
        { title: 'Can Receive', dataIndex: 'can_receive', render: can => <Tag color={can ? 'blue' : 'default'}>{can ? 'Yes' : 'No'}</Tag> },
        {
            title: 'Actions', key: 'action', render: (_, record) => (
                <Space size="small">
                    <Tooltip title="Edit Gateway"><Button icon={<EditOutlined />} size="small" onClick={() => showGatewayModal(record)}/></Tooltip>
                    <Tooltip title="Clone Gateway"><Button icon={<CopyOutlined />} size="small" onClick={() => showGatewayModal(record, true)}/></Tooltip>
                    <Tooltip title={record.is_active ? "Suspend All Pairs" : "Resume All Pairs"}>
                        <Popconfirm title={`This will ${record.is_active ? 'deactivate' : 'activate'} this gateway and ALL its pairs. Are you sure?`} onConfirm={() => handleToggleGateway(record._id, record.is_active)}>
                            <Button icon={record.is_active ? <PauseCircleOutlined /> : <PlayCircleOutlined />} size="small"/>
                        </Popconfirm>
                    </Tooltip>
                    <Popconfirm title="Are you sure to delete this gateway? All associated pairs will also be deleted." onConfirm={() => handleDeleteGateway(record._id)}><Button icon={<DeleteOutlined/>} danger size="small"/></Popconfirm>
                </Space>
            ), width: 180
        }
    ], [gateways, showGatewayModal, handleToggleGateway, handleDeleteGateway, baseImageUrl]);


    // --- PAIR TABLE COMPONENTS & LOGIC (WITH SEARCH/FILTER) ---
    const filteredPairs = useMemo(() => {
        return pairs.filter(p => {
            const matchesSearch = pairSearchText ?
                (p.from_gateway?.name || '').toLowerCase().includes(pairSearchText.toLowerCase()) ||
                (p.to_gateway?.name || '').toLowerCase().includes(pairSearchText.toLowerCase()) ||
                (p.from_gateway?.symbol || '').toLowerCase().includes(pairSearchText.toLowerCase()) ||
                (p.to_gateway?.symbol || '').toLowerCase().includes(pairSearchText.toLowerCase())
                : true;
            const matchesStatus = pairFilterStatus === 'all' ? true :
                                  (pairFilterStatus === 'active' ? p.is_active : !p.is_active);
            return matchesSearch && matchesStatus;
        });
    }, [pairs, pairSearchText, pairFilterStatus]);

    const pairColumns = useMemo(() => [
        { title: 'From Gateway', dataIndex: ['from_gateway', 'name'], render: (name, record) => <Space><Avatar size="small" src={record.from_gateway?.image_url && `${baseImageUrl}${record.from_gateway.image_url}`}/>{name} ({record.from_gateway?.symbol})</Space>, sorter: (a, b) => (a.from_gateway?.name || '').localeCompare(b.from_gateway?.name || '') },
        { title: 'To Gateway', dataIndex: ['to_gateway', 'name'], render: (name, record) => <Space><Avatar size="small" src={record.to_gateway?.image_url && `${baseImageUrl}${record.to_gateway.image_url}`}/>{name} ({record.to_gateway?.symbol})</Space>, sorter: (a, b) => (a.to_gateway?.name || '').localeCompare(b.to_gateway?.name || '') },
        { title: 'Exchange Rate', dataIndex: 'exchange_rate', sorter: (a, b) => a.exchange_rate - b.exchange_rate },
        { title: 'Commission (%)', dataIndex: 'commission_percentage', render: val => `${val}%`, sorter: (a, b) => a.commission_percentage - b.commission_percentage },
        { title: 'Fixed Fee', dataIndex: 'fixed_fee', sorter: (a, b) => a.fixed_fee - b.fixed_fee },
        { title: 'Min Amount', dataIndex: 'min_amount', sorter: (a, b) => a.min_amount - b.min_amount },
        { title: 'Max Amount', dataIndex: 'max_amount', sorter: (a, b) => a.max_amount - b.max_amount },
        { title: 'Active', dataIndex: 'is_active', render: active => <Tag color={active ? 'green' : 'red'}>{active ? 'Yes' : 'No'}</Tag>, filters: [{ text: 'Active', value: true }, { text: 'Inactive', value: false }], onFilter: (value, record) => record.is_active === value },
        {
            title: 'Actions', key: 'action', render: (_, record) => (
                <Space size="small">
                    <Tooltip title="Edit Pair"><Button icon={<EditOutlined />} size="small" onClick={() => showPairModal(record)}/></Tooltip>
                    <Popconfirm title="Are you sure to delete this pair?" onConfirm={() => handleDeletePair(record._id)}><Button icon={<DeleteOutlined/>} danger size="small"/></Popconfirm>
                </Space>
            ), width: 100
        }
    ], [showPairModal, handleDeletePair, baseImageUrl]);


    // --- UPLOAD LOGIC ---
    const uploadProps = {
        name: 'image',
        multiple: false,
        action: `${apiClient.defaults.baseURL}/upload`, // Corrected to remove '/api' from action path if backend serves it directly under /api/upload
        headers: {
            authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        showUploadList: false,
        beforeUpload: (file) => {
            const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
            if (!isJpgOrPng) {
                message.error('You can only upload JPG/PNG file!');
            }
            const isLt2M = file.size / 1024 / 1024 < 2;
            if (!isLt2M) {
                message.error('Image must smaller than 2MB!');
            }
            return isJpgOrPng && isLt2M;
        },
        onChange: (info) => {
            if (info.file.status === 'uploading') {
                setUploading(true);
                return;
            }
            if (info.file.status === 'done') {
                setUploading(false);
                const imageUrl = info.file.response.url || info.file.response.image;
                gatewayForm.setFieldsValue({ image_url: imageUrl });
                message.success(`${info.file.name} uploaded successfully.`);
            } else if (info.file.status === 'error') {
                setUploading(false);
                message.error(`${info.file.name} upload failed: ${info.file.response?.message || 'Server error'}`);
            }
        },
    };


    // --- TAB ITEMS ---
    const mainTabs = [
        {
            key: '1',
            label: <><BankOutlined /> Gateway Management</>,
            forceRender: true,
            children: (
                <>
                    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                        <Col xs={24} md={12}>
                            <Search
                                placeholder="Search gateways by name or symbol"
                                allowClear
                                onSearch={setGatewaySearchText}
                                onChange={(e) => setGatewaySearchText(e.target.value)}
                                style={{ width: '100%' }}
                                id="gateway-search-box"
                                enterButton={<SearchOutlined />}
                            />
                        </Col>
                        <Col xs={24} md={12}>
                            <Select
                                defaultValue="all"
                                style={{ width: '100%' }}
                                onChange={setGatewayFilterStatus}
                                options={[
                                    { value: 'all', label: 'All Statuses' },
                                    { value: 'active', label: 'Active' },
                                    { value: 'inactive', label: 'Inactive' },
                                ]}
                            />
                        </Col>
                    </Row>
                    {isOrderChanged && <Alert message="Gateway order has changed. Remember to save changes!" type="info" showIcon action={<Button size="small" type="primary" icon={<SaveOutlined />} onClick={handleSaveOrder}>Save Order</Button>} style={{ marginBottom: 16 }} />}
                    {engineStats.lowReserveGateways.length > 0 && (
                        <Alert
                            message="Low Reserve Warning!"
                            description={
                                <ul style={{ margin: 0, paddingLeft: 20 }}>
                                    {engineStats.lowReserveGateways.map(g => (
                                        <li key={g._id}>Gateway **{g.name} ({g.symbol})** has a low reserve: {g.reserve?.toFixed(2)} (Threshold: {g.low_reserve_threshold?.toFixed(2)}).</li>
                                    ))}
                                </ul>
                            }
                            type="warning"
                            showIcon
                            style={{ marginBottom: 16 }}
                        />
                    )}
                    <DragDropContext onDragEnd={onGatewayDragEnd}>
                        <Table
                            dataSource={filteredGateways}
                            rowKey="_id"
                            pagination={false}
                            loading={loading}
                            components={{
                                body: {
                                    wrapper: (props) => (
                                        <Droppable droppableId="gateways-droppable">
                                            {(provided) => (
                                                <tbody ref={provided.innerRef} {...provided.droppableProps} {...props} />
                                            )}
                                        </Droppable>
                                    ),
                                    row: GatewayDraggableBodyRow
                                }
                            }}
                            columns={gatewayColumns}
                            bordered
                            className="ant-table-striped"
                        />
                    </DragDropContext>
                </>
            )
        },
        {
            key: '2',
            label: <><SwapOutlined /> Pair Management</>,
            children: (
                <>
                    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                        <Col xs={24} md={12}>
                            <Search
                                placeholder="Search pairs by gateway name or symbol"
                                allowClear
                                onSearch={setPairSearchText}
                                onChange={(e) => setPairSearchText(e.target.value)}
                                style={{ width: '100%' }}
                                enterButton={<SearchOutlined />}
                            />
                        </Col>
                        <Col xs={24} md={12}>
                            <Select
                                defaultValue="all"
                                style={{ width: '100%' }}
                                onChange={setPairFilterStatus}
                                options={[
                                    { value: 'all', label: 'All Statuses' },
                                    { value: 'active', label: 'Active' },
                                    { value: 'inactive', label: 'Inactive' },
                                ]}
                            />
                        </Col>
                    </Row>
                    <Table
                        dataSource={filteredPairs}
                        rowKey="_id"
                        pagination={{ pageSize: 10 }}
                        loading={loading}
                        columns={pairColumns}
                        bordered
                        className="ant-table-striped"
                    />
                </>
            )
        },
        {
            key: '3',
            label: <><BarChartOutlined /> Network Visualization</>,
            children: (
                <div style={{ height: '500px', border: '1px solid #eee', borderRadius: '8px', overflow: 'hidden' }}>
                    {loading ? (
                        <Spin tip="Loading Network..." style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }} />
                    ) : (
                        <ReactFlow
                            elements={networkElements}
                            fitView
                            minZoom={0.1}
                            maxZoom={4}
                        >
                            <MiniMap />
                            <Controls />
                            <Background color="#aaa" gap={16} />
                        </ReactFlow>
                    )}
                </div>
            )
        },
    ];

    return (
        <div style={{ padding: '24px', background: '#f5f7fa', minHeight: '100vh' }}>
            {/* Custom CSS styles */}
            <style>{`
                .stat-card .ant-statistic-title {
                    font-size: 14px;
                    color: #595959;
                }
                .stat-card .ant-statistic-content {
                    font-size: 24px;
                }
                .ant-table-striped .ant-table-tbody > tr:nth-child(odd) {
                    background-color: #fafafa;
                }
                .ant-table-striped .ant-table-tbody > tr:hover > td {
                    background-color: #e6f7ff !important;
                }
                .ant-table-tbody > tr.status-row-completed > td { background-color: #f6ffed !important; }
                .ant-table-tbody > tr.status-row-pending > td { background-color: #fffbe6 !important; }
                .ant-table-tbody > tr.status-row-cancelled > td { background-color: #fff1f0 !important; }
                .ant-table-tbody > tr.status-row-completed:hover > td { background-color: #e0f0d2 !important; }
                .ant-table-tbody > tr.status-row-pending:hover > td { background-color: #fff0c7 !important; }
                .ant-table-tbody > tr.status-row-cancelled:hover > td { background-color: #fcebeb !important; }
            `}</style>

            <Title level={2}>💸 Economic Command Center</Title>
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
                <Col xs={24} md={6}><StatCard icon={<BankOutlined />} title="Active Gateways" value={engineStats.activeGateways} loading={loading} tooltip="Number of active gateways" /></Col>
                <Col xs={24} md={6}><StatCard icon={<SwapOutlined />} title="Active Pairs" value={engineStats.activePairs} loading={loading} tooltip="Number of active exchange pairs" /></Col>
                <Col xs={24} md={6}><StatCard icon={<BarChartOutlined />} title="Most Profitable Pair" value={engineStats.mostProfitablePair?.name || 'N/A'} loading={loading} tooltip={`Est. Profit: ${engineStats.mostProfitablePair?.profit?.toFixed(2) || 'N/A'}`} /></Col>
                <Col xs={24} md={6}><Card><Alert message="Low Reserve Gateways" description={engineStats.lowReserveGateways.length > 0 ? engineStats.lowReserveGateways.map(g => g.symbol).join(', ') : "All reserves healthy."} type={engineStats.lowReserveGateways.length > 0 ? 'warning' : 'success'} showIcon /></Card></Col>
            </Row>

            <Card style={{ borderRadius: '8px', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.09)' }}>
                <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 16}}>
                    <Space>
                        <Button type="primary" icon={<PlusOutlined />} onClick={() => showGatewayModal()}>New Gateway</Button>
                        <Button icon={<PlusOutlined />} onClick={() => showPairModal()}>New Pair</Button>
                    </Space>
                </div>
                <Tabs defaultActiveKey="1" items={mainTabs} />
            </Card>
            
            {/* Gateway Modal */}
            <Modal
                title={editingGateway ? "Edit Gateway" : "Add New Gateway"}
                open={isGatewayModalVisible}
                onOk={gatewayForm.submit}
                onCancel={() => setIsGatewayModalVisible(false)}
                confirmLoading={loading}
                forceRender
            >
                <Form form={gatewayForm} layout="vertical" onFinish={handleGatewaySubmit}>
                    <Form.Item name="name" label="Gateway Name" rules={[{ required: true, message: 'Please enter gateway name!' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="symbol" label="Symbol (e.g., USD, BDT, BTC)" rules={[{ required: true, message: 'Please enter symbol!' }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="currency_symbol" label="Currency (e.g., BDT, USD)" rules={[{required: true}]}><Input/></Form.Item>
                    <Form.Item name="type" label="Type" rules={[{ required: true, message: 'Please select type!' }]}>
                        <Select>
                            <Option value="E-Wallet">E-Wallet</Option>
                            <Option value="Bank">Bank</Option>
                            <Option value="Crypto">Crypto</Option>
                            <Option value="Mobile Banking">Mobile Banking</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item label="Icon URL">
                        <Space direction="vertical" style={{ width: '100%' }}>
                            <Form.Item name="image_url" noStyle>
                                <Input placeholder="Enter image URL or upload" />
                            </Form.Item>
                            <Text type="secondary">Or</Text>
                            <Upload {...uploadProps}>
                                <Button icon={<UploadOutlined />} loading={uploading}>Click to Upload</Button>
                            </Upload>
                        </Space>
                    </Form.Item>
                    <Form.Item name="reserve" label="Current Reserve" rules={[{ type: 'number', min: 0, message: 'Reserve must be non-negative!' }]} initialValue={0}>
                        <InputNumber style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item name="low_reserve_threshold" label="Low Reserve Threshold" rules={[{ type: 'number', min: 0, message: 'Threshold must be non-negative!' }]} initialValue={1000}>
                        <InputNumber style={{ width: '100%' }} placeholder="e.g., 1000" />
                    </Form.Item>
                    <Form.Item name="our_account_details" label="Our Account Details">
                        <Input.TextArea/>
                    </Form.Item>
                    <Row gutter={16}>
                        <Col span={8}><Form.Item name="is_active" label="Active" valuePropName="checked"><Switch/></Form.Item></Col>
                        <Col span={8}><Form.Item name="can_send" label="Can Send" valuePropName="checked"><Switch/></Form.Item></Col>
                        <Col span={8}><Form.Item name="can_receive" label="Can Receive" valuePropName="checked"><Switch/></Form.Item></Col>
                    </Row>
                </Form>
            </Modal>
            
            {/* Pair Modal */}
            <Modal
                title={editingPair ? 'Edit Pair' : 'Add Pair'}
                open={isPairModalVisible}
                onOk={pairForm.submit}
                onCancel={() => setIsPairModalVisible(false)}
                confirmLoading={loading}
                forceRender
            >
                <Form form={pairForm} layout="vertical" onFinish={handlePairSubmit} onValuesChange={handleProfitCalc}>
                    <Form.Item name="from_gateway" label="From Gateway" rules={[{required: true}]}><Select>{gateways.map(g=><Option key={g._id} value={g._id}>{g.name} ({g.symbol})</Option>)}</Select></Form.Item>
                    <Form.Item name="to_gateway" label="To Gateway" rules={[{required: true}]}><Select>{gateways.map(g=><Option key={g._id} value={g._id}>{g.name} ({g.symbol})</Option>)}</Select></Form.Item>
                    <Form.Item name="exchange_rate" label="Exchange Rate" rules={[{required: true, type: 'number', min: 0, message: 'Rate must be positive!'}]} initialValue={1}>
                        <InputNumber style={{width: '100%'}}/>
                    </Form.Item>
                    <Form.Item name="commission_percentage" label="Commission (%)" rules={[{required: true, type: 'number', min: 0, max: 100, message: 'Commission must be between 0-100!'}]} initialValue={0}>
                        <InputNumber style={{width: '100%'}}/>
                    </Form.Item>
                    <Form.Item name="fixed_fee" label="Fixed Fee" rules={[{required: true, type: 'number', min: 0, message: 'Fixed fee must be non-negative!'}]} initialValue={0}>
                        <InputNumber style={{width: '100%'}}/>
                    </Form.Item>
                    <Form.Item name="send_amount" label="Test Send Amount (for profit preview)" initialValue={100} >
                        <InputNumber style={{width: '100%'}}/>
                    </Form.Item>
                    <Alert message={`Estimated Profit for Test Amount: ${profitPreview.toFixed(2)}`} type="info" showIcon style={{ marginBottom: 16 }} />
                    <Form.Item name="min_amount" label="Minimum Exchange Amount" rules={[{required: true, type: 'number', min: 0, message: 'Min amount must be positive!'}]} initialValue={1}>
                        <InputNumber style={{width: '100%'}}/>
                    </Form.Item>
                    <Form.Item name="max_amount" label="Maximum Exchange Amount" rules={[{required: true, type: 'number', min: 0, message: 'Max amount must be positive!'}]} initialValue={10000}>
                        <InputNumber style={{width: '100%'}}/>
                    </Form.Item>
                    <Form.Item name="is_active" label="Is Active" valuePropName="checked">
                        <Switch/>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default ExchangeEngine;