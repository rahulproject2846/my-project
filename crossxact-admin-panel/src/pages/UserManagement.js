// src/pages/UserManagement.js (v4.2 - All Features Restored & Fixed)

"use client"; // Admin panel running on Next.js/React

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Table, Spin, Button, Modal, Form, Input, Select, Switch, message, Popconfirm, Tag, Tooltip, Space, Typography, Row, Col, Card, Statistic,
    DatePicker, Upload, Alert, List, Dropdown, Progress, Tabs, Avatar, Popover, Descriptions, Timeline
} from 'antd';
import {
    PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, MailOutlined, PhoneOutlined, LockOutlined, CheckCircleOutlined,
    SyncOutlined, SearchOutlined, FilterOutlined, EyeOutlined, KeyOutlined, UploadOutlined, DownOutlined, UserSwitchOutlined,
    FileExcelOutlined, MessageOutlined, ExclamationCircleOutlined, QuestionCircleOutlined, TeamOutlined, UserAddOutlined, StopOutlined,
    SafetyCertificateOutlined, CrownOutlined, ThunderboltOutlined, WarningFilled, HourglassOutlined, EyeInvisibleOutlined, SaveOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient'; // Assuming apiClient is configured
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import zxcvbn from 'zxcvbn';
import Papa from 'papaparse';

dayjs.extend(relativeTime);

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { Search } = Input;
const { TabPane } = Tabs;

// --- Helper Components ---

const StatCard = ({ icon, title, value, loading, color }) => (
    <Card variant="borderless" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <Spin spinning={loading}><Statistic title={title} value={value} prefix={<span style={{ color }}>{icon}</span>} valueStyle={{ color }} /></Spin>
    </Card>
);

const PasswordStrengthMeter = ({ password }) => {
    if (!password) return null;
    const result = zxcvbn(password);
    const score = result.score;
    const colors = ['#f5222d', '#faad14', '#fadb14', '#a0d911', '#52c41a'];
    const strengthText = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    return (
        <Space direction="vertical" style={{ width: '100%', marginTop: 8 }}>
            <Progress percent={(score + 1) * 20} steps={5} strokeColor={colors[score]} showInfo={false} />
            <Text style={{ color: colors[score], fontSize: '12px' }}>Strength: {strengthText[score]}. {result.feedback?.warning}</Text>
        </Space>
    );
};

const GamificationBadge = ({ badge }) => {
    const badgeStyles = { 'Power Exchanger': { color: '#f5222d', icon: <ThunderboltOutlined /> }, 'Early Bird': { color: '#1890ff', icon: <HourglassOutlined /> }, 'Valued Customer': { color: '#52c41a', icon: <CrownOutlined /> } };
    const style = badgeStyles[badge.name] || {};
    return (<Tooltip title={badge.description}><Tag color={style.color} icon={style.icon}>{badge.name}</Tag></Tooltip>);
};

const EditableCell = ({ editing, dataIndex, title, inputType, record, index, children, ...restProps }) => {
    const inputNode = inputType === 'select' ? <Select style={{ width: 120 }}><Option value="admin">Admin</Option><Option value="user">User</Option></Select> : <Input />;
    return (<td {...restProps}>{editing ? (<Form.Item name={dataIndex} style={{ margin: 0 }} rules={[{ required: true, message: `Please Input ${title}!` }]}>{inputNode}</Form.Item>) : (children)}</td>);
};

// --- Main Component ---
const UserManagement = () => {
    const [mainForm] = Form.useForm();
    const [inlineForm] = Form.useForm();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [password, setPassword] = useState('');
    const [filters, setFilters] = useState({ search: '', roles: [], status: [], registrationDate: null });
    const [selectedRowKeys, setSelectedRowKeys] = useState([]);
    const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);
    const [viewingUser, setViewingUser] = useState(null);
    const [profileLoading, setProfileLoading] = useState(false);
    const [editingKey, setEditingKey] = useState('');
    const [savedViews, setSavedViews] = useState(() => {
        if (typeof window !== 'undefined') {
            return JSON.parse(localStorage.getItem('userManagementViews') || '{}');
        }
        return {};
    });

    const fetchUsersAndStats = useCallback(async () => {
        setLoading(true);
        try {
            const params = { search: filters.search, roles: filters.roles?.join(','), status: filters.status?.join(','), registrationDateStart: filters.registrationDate ? filters.registrationDate[0].format('YYYY-MM-DD') : undefined, registrationDateEnd: filters.registrationDate ? filters.registrationDate[1].format('YYYY-MM-DD') : undefined };
            const usersRes = await apiClient.get('/users/paged', { params });
            setUsers(usersRes.data?.users || []);
        } catch (error) {
            message.error('Failed to load user data: ' + (error.response?.data?.message || error.message));
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { fetchUsersAndStats(); }, [fetchUsersAndStats]);

    // DERIVED STATE: Calculate stats from the fetched users array
    const userStats = useMemo(() => {
        const total = users.length;
        const active = users.filter(u => u.account_status === 'active').length;
        const suspended = total - active;
        const newThisMonth = users.filter(u => dayjs(u.createdAt).isAfter(dayjs().subtract(1, 'month'))).length;
        return { total, active, suspended, newThisMonth };
    }, [users]);
    
    // DEMO DATA: Add badges and flags for UI demonstration
    const getDummyBadges = (userId) => {
        const badges = [{ name: 'Power Exchanger', description: 'Over 50 successful exchanges.' }, { name: 'Early Bird', description: 'Registered in the first year.' }, { name: 'Valued Customer', description: 'Has over ৳50,000 in total volume.' }];
        return badges.filter((_, index) => (userId.charCodeAt(5) + index) % 3 === 0);
    };
    const getDummyFlags = (userId) => {
        const flags = [{ name: 'High Refund Rate', description: 'More than 20% of tx are refunded.', icon: WarningFilled, color: '#faad14' }, { name: 'Multiple IPs', description: 'Logged in from 5+ IPs this week.', icon: EyeInvisibleOutlined, color: '#1890ff' }];
        return flags.filter((_, index) => (userId.charCodeAt(3) + index) % 4 === 0);
    };
    const usersWithDemoData = useMemo(() => users.map(user => ({ ...user, badges: getDummyBadges(user._id), flags: getDummyFlags(user._id) })), [users]);
    
    // --- Saved Views Logic ---
    const saveCurrentView = () => {
        const viewName = prompt("Enter a name for this view:");
        if (viewName && viewName.trim() !== '') {
            const newViews = { ...savedViews, [viewName]: filters };
            setSavedViews(newViews);
            localStorage.setItem('userManagementViews', JSON.stringify(newViews));
            message.success(`View "${viewName}" saved!`);
        }
    };
    const applySavedView = (viewName) => setFilters(savedViews[viewName]);
    const deleteSavedView = (viewName) => {
        const newViews = { ...savedViews };
        delete newViews[viewName];
        setSavedViews(newViews);
        localStorage.setItem('userManagementViews', JSON.stringify(newViews));
        message.info(`View "${viewName}" deleted.`);
    };

    // --- Editing & Action Logic ---
    const isEditing = (record) => record._id === editingKey;
    const edit = (record) => {
        inlineForm.setFieldsValue({ role: record.roles[0]?.name || 'user', ...record });
        setEditingKey(record._id);
    };
    const cancel = () => setEditingKey('');
    const saveInlineEdit = async (userId) => {
        try {
            const row = await inlineForm.validateFields();
            await apiClient.put(`/users/${userId}`, { roles: [row.role] });
            message.success("User role updated successfully!");
            setEditingKey('');
            fetchUsersAndStats();
        } catch (errInfo) {
            message.error("Failed to update user.");
        }
    };
    
    const showModal = (user = null) => {
        setEditingUser(user);
        setPassword('');
        if (user) {
            mainForm.setFieldsValue({ ...user, role: user.roles?.[0]?.name || 'user', is_active: user.account_status === 'active', is_verified: user.is_verified });
        } else {
            mainForm.resetFields();
            mainForm.setFieldsValue({ is_active: true, is_verified: false, role: 'user' });
        }
        setIsModalVisible(true);
    };

    const handleFormSubmit = async (values) => {
        const payload = { ...values, account_status: values.is_active ? 'active' : 'suspended', roles: [values.role] };
        try {
            if (editingUser) {
                await apiClient.put(`/users/${editingUser._id}`, payload);
                message.success('User updated successfully!');
            } else {
                if (!payload.password) return message.error('Password is required for new users.');
                await apiClient.post('/users/admin', payload);
                message.success('User created successfully!');
            }
            fetchUsersAndStats();
            setIsModalVisible(false);
        } catch (error) {
            message.error('Operation failed: ' + (error.response?.data?.message || error.message));
        }
    };
    
    const handleDelete = (userIds) => {
        const idArray = Array.isArray(userIds) ? userIds : [userIds];
        if (idArray.length === 0) return;
        Modal.confirm({
            title: `Delete ${idArray.length} user(s)?`, icon: <ExclamationCircleOutlined />,
            content: 'This action is permanent and cannot be undone.', okText: 'Yes, Delete', okType: 'danger',
            onOk: async () => {
                try {
                    await apiClient.post('/users/bulk-delete', { userIds: idArray });
                    message.success(`${idArray.length} user(s) deleted.`);
                    fetchUsersAndStats();
                    setSelectedRowKeys([]);
                } catch (error) {
                    message.error('Delete failed: ' + (error.response?.data?.message || error.message));
                }
            },
        });
    };
    
    const handleBulkAction = async (actionKey) => {
        if (selectedRowKeys.length === 0) return message.warning('Please select at least one user.');
        const action = JSON.parse(actionKey);
        try {
            await apiClient.post('/users/bulk-action', { userIds: selectedRowKeys, action });
            message.success(`Bulk action '${action.type}' applied successfully.`);
            fetchUsersAndStats();
            setSelectedRowKeys([]);
        } catch (error) {
            message.error('Bulk action failed: ' + (error.response?.data?.message || error.message));
        }
    };

    const handleExport = () => {
        const dataToExport = users.map(u => ({ ID: u._id, Username: u.username, Email: u.email, Role: u.roles?.map(r => r.name).join(', ') || 'user', Status: u.account_status, 'Registered On': dayjs(u.createdAt).format('YYYY-MM-DD HH:mm'), 'Last Login': u.lastLoginAt ? dayjs(u.lastLoginAt).format('YYYY-MM-DD HH:mm') : 'N/A' }));
        const csv = Papa.unparse(dataToExport);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.setAttribute("download", `users_${dayjs().format('YYYY-MM-DD')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const bulkActionsMenu = [
        { key: JSON.stringify({ type: 'status', payload: 'active' }), label: 'Set as Active', icon: <CheckCircleOutlined /> },
        { key: JSON.stringify({ type: 'status', payload: 'suspended' }), label: 'Set as Suspended', icon: <StopOutlined /> },
        { type: 'divider' },
        { key: JSON.stringify({ type: 'role', payload: 'admin' }), label: 'Assign Admin Role', icon: <SafetyCertificateOutlined /> },
        { key: JSON.stringify({ type: 'role', payload: 'user' }), label: 'Assign User Role', icon: <UserOutlined /> },
        { type: 'divider' },
        { key: 'delete', label: 'Delete Selected', icon: <DeleteOutlined />, danger: true },
    ];
    
    const handleBulkMenuClick = ({ key }) => {
        if (key === 'delete') {
            handleDelete(selectedRowKeys);
        } else {
            handleBulkAction(key);
        }
    };

    const showUserProfile = async (user) => {
        setViewingUser(user); setIsProfileModalVisible(true); setProfileLoading(true);
        try {
            const [sessionsRes, auditRes, transactionsRes] = await Promise.all([apiClient.get(`/users/${user._id}/sessions`).catch(() => ({ data: [] })), apiClient.get(`/audit-logs?targetId=${user._id}`).catch(() => ({ data: { logs: [] } })), apiClient.get(`/transactions?userId=${user._id}`).catch(() => ({ data: { transactions: [] } }))]);
            setViewingUser(prev => ({ ...prev, sessions: sessionsRes.data, auditTrail: auditRes.data.logs, transactions: transactionsRes.data.transactions }));
        } catch (error) {
            message.error('Failed to load full user profile.');
        } finally {
            setProfileLoading(false);
        }
    };

    const columns = useMemo(() => [
        { title: 'User', dataIndex: 'username', width: 250, fixed: 'left', render: (text, record) => (<Popover content={<Space direction="vertical">{record.badges?.map(b => <GamificationBadge key={b.name} badge={b} />)}</Space>} title="Gamification Badges" trigger="hover"><Space><Avatar style={{ backgroundColor: record.roles?.some(r => r.name === 'admin') ? '#1890ff' : '#87d068' }} icon={<UserOutlined />} /><Space direction="vertical" size={0}><Text strong>{text}</Text><Text type="secondary">{record.email}</Text></Space></Space></Popover>) },
        { title: 'Flags', key: 'flags', width: 100, align: 'center', render: (_, record) => <Space>{record.flags?.map(f => <Tooltip key={f.name} title={f.description}>{React.createElement(f.icon, {style:{color: f.color, fontSize: '16px'}})}</Tooltip>)}</Space> },
        { title: 'Role', dataIndex: 'role', width: 150, editable: true, render: (_, record) => <Tag color={record.roles[0]?.name === 'admin' ? 'geekblue' : 'green'}>{record.roles[0]?.name.toUpperCase()}</Tag> },
        { title: 'Status', dataIndex: 'account_status', width: 120, render: (status) => <Tag color={status === 'active' ? 'success' : 'error'}>{status.toUpperCase()}</Tag> },
        { title: 'Registered On', dataIndex: 'createdAt', render: date => dayjs(date).format('D MMM YYYY') },
        { title: 'Actions', key: 'action', fixed: 'right', width: 180, render: (_, record) => { const editable = isEditing(record); return editable ? (<Space><Button type="primary" onClick={() => saveInlineEdit(record._id)} size="small" icon={<SaveOutlined />}>Save</Button><Popconfirm title="Sure to cancel?" onConfirm={cancel}><Button size="small">Cancel</Button></Popconfirm></Space>) : (<Space size="small"><Tooltip title="Inline Edit"><Button size="small" icon={<EditOutlined />} onClick={() => edit(record)} /></Tooltip><Tooltip title="View Profile"><Button size="small" icon={<EyeOutlined />} onClick={() => showUserProfile(record)} /></Tooltip><Popconfirm title="Sure to delete?" onConfirm={() => handleDelete(record._id)}><Button size="small" icon={<DeleteOutlined />} danger /></Popconfirm></Space>) } },
    ], [editingKey]);

    const mergedColumns = columns.map(col => {
        if (!col.editable) return col;
        return { ...col, onCell: (record) => ({ record, inputType: col.dataIndex === 'role' ? 'select' : 'text', dataIndex: col.dataIndex, title: col.title, editing: isEditing(record) }) };
    });

    return (
        <div style={{ padding: '24px' }}>
            <Title level={2} style={{ marginBottom: '4px' }}><TeamOutlined /> User Hub v4.2</Title>
            <Text type="secondary" style={{ display: 'block', marginBottom: '24px' }}>Complete user management with derived stats, bulk actions, and saved views.</Text>

            <Row gutter={[24, 24]} style={{ marginBottom: 24 }}>
                <Col xs={24} sm={12} md={6}><StatCard icon={<TeamOutlined />} title="Total Users" value={userStats.total} loading={loading} color="#1890ff" /></Col>
                <Col xs={24} sm={12} md={6}><StatCard icon={<UserAddOutlined />} title="New This Month" value={userStats.newThisMonth} loading={loading} color="#52c41a" /></Col>
                <Col xs={24} sm={12} md={6}><StatCard icon={<CheckCircleOutlined />} title="Active Users" value={userStats.active} loading={loading} color="#3f8600" /></Col>
                <Col xs={24} sm={12} md={6}><StatCard icon={<StopOutlined />} title="Suspended Users" value={userStats.suspended} loading={loading} color="#f5222d" /></Col>
            </Row>
            
            <Card>
                <Space direction="vertical" style={{width: '100%'}} size="middle">
                    <Space wrap>
                        <Text strong>Saved Views:</Text>
                        {Object.keys(savedViews).length > 0 ? Object.keys(savedViews).map(viewName => (<Tag.CheckableTag key={viewName} checked={JSON.stringify(filters) === JSON.stringify(savedViews[viewName])} onChange={() => applySavedView(viewName)} style={{border: '1px solid #d9d9d9', padding: '2px 8px'}}>{viewName} <DeleteOutlined style={{fontSize: '10px', marginLeft: 4, cursor: 'pointer'}} onClick={(e) => {e.stopPropagation(); deleteSavedView(viewName);}}/></Tag.CheckableTag>)) : <Text type="secondary">No saved views.</Text>}
                        <Button type="dashed" size="small" onClick={saveCurrentView}>+ Save Current View</Button>
                    </Space>
                    <Row gutter={[16, 16]} justify="space-between" align="middle">
                        <Col flex="auto"><Search placeholder="Search by username, email..." onSearch={val => setFilters(p => ({ ...p, search: val }))} allowClear enterButton /></Col>
                        <Col><Tooltip title="Refresh Data"><Button shape="circle" icon={<SyncOutlined />} onClick={fetchUsersAndStats} loading={loading} /></Tooltip></Col>
                    </Row>
                    <Row justify="space-between">
                        <Col>
                            <Space>
                                <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>Add User</Button>
                                <Button icon={<FileExcelOutlined />} onClick={handleExport} disabled={users.length === 0}>Export CSV</Button>
                                <Dropdown menu={{ items: bulkActionsMenu, onClick: handleBulkMenuClick }} disabled={selectedRowKeys.length === 0}>
                                    <Button>Bulk Actions ({selectedRowKeys.length}) <DownOutlined /></Button>
                                </Dropdown>
                            </Space>
                        </Col>
                        <Col>{selectedRowKeys.length > 0 && <Text type="secondary">{selectedRowKeys.length} user(s) selected</Text>}</Col>
                    </Row>
                </Space>
                <Form form={inlineForm} component={false}>
                    <Table style={{ marginTop: 20 }} components={{ body: { cell: EditableCell } }} columns={mergedColumns} dataSource={usersWithDemoData} rowKey="_id" loading={loading} scroll={{ x: 1200 }} rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}/>
                </Form>
            </Card>

            <Modal title={editingUser ? `Editing ${editingUser.username}` : 'Add New User'} open={isModalVisible} onOk={mainForm.submit} onCancel={() => setIsModalVisible(false)} confirmLoading={loading} width={600} destroyOnHidden>
                <Form form={mainForm} layout="vertical" onFinish={handleFormSubmit} initialValues={{ is_active: true, role: 'user' }}>
                    <Row gutter={16}><Col span={12}><Form.Item name="username" label="Username" rules={[{ required: true }]}><Input prefix={<UserOutlined />} /></Form.Item></Col><Col span={12}><Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input prefix={<MailOutlined />} /></Form.Item></Col></Row>
                    <Form.Item name="phone" label="Phone Number"><Input prefix={<PhoneOutlined />} /></Form.Item>
                    <Form.Item name="role" label="Role" rules={[{ required: true }]}><Select options={[{ value: 'user', label: 'User' }, { value: 'admin', label: 'Admin' }]} /></Form.Item>
                    <Row gutter={16}><Col span={12}><Form.Item name="is_active" label="Account Status" valuePropName="checked"><Switch checkedChildren="Active" unCheckedChildren="Suspended" /></Form.Item></Col><Col span={12}><Form.Item name="is_verified" label="Email Verified" valuePropName="checked"><Switch /></Form.Item></Col></Row>
                    <Form.Item name="password" label={editingUser ? "New Password (optional)" : "Password"} help={!editingUser && "A strong password is required."} rules={[{ required: !editingUser }]}><Input.Password placeholder={editingUser ? "Leave blank to keep current" : "Enter password"} onChange={e => setPassword(e.target.value)} /></Form.Item>
                    <PasswordStrengthMeter password={password} />
                </Form>
            </Modal>
            
            <Modal title="User Profile" open={isProfileModalVisible} onCancel={() => setIsProfileModalVisible(false)} footer={null} width={1000} destroyOnHidden>
                <Spin spinning={profileLoading}>
                    {viewingUser && (
                         <Tabs defaultActiveKey="journey">
                            <TabPane tab="Overview" key="overview">
                                <Row gutter={[32, 16]} style={{paddingTop: 16}}>
                                    <Col span={8} style={{ textAlign: 'center' }}><Avatar size={128} icon={<UserOutlined />} /><Title level={4} style={{ marginTop: 8 }}>{viewingUser.username}</Title><Text type="secondary">{viewingUser.email}</Text><div><Tag color={viewingUser.roles?.some(r=>r.name === 'admin') ? "geekblue" : "green"}>{viewingUser.roles?.map(r=>r.name).join(', ').toUpperCase()}</Tag></div></Col>
                                    <Col span={16}><Descriptions title="Account Details" bordered column={1} size="small"><Descriptions.Item label="Status">{viewingUser.account_status}</Descriptions.Item><Descriptions.Item label="Registered">{dayjs(viewingUser.createdAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item><Descriptions.Item label="Last Login">{viewingUser.lastLoginAt ? dayjs(viewingUser.lastLoginAt).fromNow() : 'N/A'}</Descriptions.Item><Descriptions.Item label="Last Login IP">{viewingUser.ip_address || 'N/A'}</Descriptions.Item></Descriptions></Col>
                                </Row>
                            </TabPane>
                            <TabPane tab="User Journey" key="journey"><Timeline mode="left" style={{marginTop: 20}}>{viewingUser.auditTrail?.length > 0 ? viewingUser.auditTrail.map(event => (<Timeline.Item key={event._id} label={dayjs(event.timestamp).format('D MMM YYYY, h:mm A')}>{event.details}</Timeline.Item>)) : <Timeline.Item>No audit trail events found.</Timeline.Item>}</Timeline></TabPane>
                            <TabPane tab={`Transactions (${viewingUser.transactions?.length || 0})`} key="transactions"><Table size="small" dataSource={viewingUser.transactions} columns={[ { title: 'Tx ID', dataIndex: 'exchange_id' }, { title: 'Amount Sent', dataIndex: 'amount_sent' }, { title: 'Status', dataIndex: 'status'}, { title: 'Date', dataIndex: 'createdAt', render: d => dayjs(d).format('YYYY-MM-DD') } ]} rowKey="_id"/></TabPane>
                            <TabPane tab={`Sessions (${viewingUser.sessions?.length || 0})`} key="sessions"><Table size="small" dataSource={viewingUser.sessions} columns={[ { title: 'IP Address', dataIndex: 'ipAddress' }, { title: 'Device', dataIndex: 'userAgent', responsive: ['md'] }, { title: 'Logged In', dataIndex: 'loginTime', render: d => dayjs(d).fromNow() } ]} rowKey="_id" /></TabPane>
                         </Tabs>
                    )}
                </Spin>
            </Modal>
        </div>
    );
};

export default UserManagement;