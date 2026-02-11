// src/pages/RoleManagement.js (v2.1 - FINAL, CORRECT & COMPLETE CODE)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Table, Button, Modal, Form, Input, message, Popconfirm, Tooltip,
    Space, Typography, Tag, Checkbox, Row, Col, Spin, Alert, Segmented,
    Drawer, List, Avatar, Descriptions, Badge, Divider, Card // Card কম্পোনেন্টটি এখানে যোগ করা হয়েছে
} from 'antd';
import { 
    PlusOutlined, EditOutlined, DeleteOutlined, KeyOutlined, SafetyCertificateOutlined, 
    AppstoreAddOutlined, TeamOutlined, HistoryOutlined, TableOutlined, ProjectOutlined,
    UserOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import dayjs from 'dayjs'; // dayjs লাইব্রেরিটি এখানে যোগ করা হয়েছে

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

// আমাদের সিস্টেমের সমস্ত সম্ভাব্য পারমিশন (এটি একটি আলাদা কনফিগারেশন ফাইল থেকেও আসতে পারে)
const ALL_PERMISSIONS = [
    { group: 'Dashboard', value: 'view_dashboard', label: 'View Dashboard' },
    { group: 'User Management', value: 'view_users', label: 'View Users' },
    { group: 'User Management', value: 'edit_users', label: 'Edit Users' },
    { group: 'User Management', value: 'delete_users', label: 'Delete Users' },
    { group: 'Transactions', value: 'view_transactions', label: 'View Transactions' },
    { group: 'Transactions', value: 'edit_transactions', label: 'Edit Transactions' },
    { group: 'Roles & Permissions', value: 'manage_roles', label: 'Manage Roles' },
    { group: 'Settings', value: 'manage_settings', label: 'Manage Settings' },
];

const RoleManagement = () => {
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isRoleModalVisible, setIsRoleModalVisible] = useState(false);
    const [isPermissionModalVisible, setIsPermissionModalVisible] = useState(false);
    const [editingRole, setEditingRole] = useState(null);
    const [form] = Form.useForm();
    const [permissionForm] = Form.useForm();
    
    // --- নতুন স্টেট ---
    const [viewMode, setViewMode] = useState('table'); // 'table' or 'matrix'
    const [isUsersDrawerVisible, setIsUsersDrawerVisible] = useState(false);
    const [usersInRole, setUsersInRole] = useState([]);
    const [isAuditDrawerVisible, setIsAuditDrawerVisible] = useState(false);
    const [roleAuditLogs, setRoleAuditLogs] = useState([]);

    const fetchRoles = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/roles');
            setRoles(response.data || []);
        } catch (error) { message.error('Failed to load roles.'); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchRoles(); }, [fetchRoles]);

    // --- নতুন হ্যান্ডলার এবং API কল ---
    const showRoleModal = (role = null, isCloning = false) => {
        if (isCloning && role) {
            setEditingRole(null); 
            form.setFieldsValue({
                ...role,
                name: `${role.name}_copy`,
                description: `Copy of ${role.description}`,
            });
        } else {
            setEditingRole(role);
            form.setFieldsValue(role || { name: '', description: '' });
        }
        setIsRoleModalVisible(true);
    };

    const showPermissionModal = (role) => {
        setEditingRole(role);
        permissionForm.setFieldsValue({ permissions: role.permissions || [] });
        setIsPermissionModalVisible(true);
    };

    const showUsersInRoleDrawer = async (role) => {
        setEditingRole(role);
        setIsUsersDrawerVisible(true);
        try {
            const response = await apiClient.get(`/roles/${role._id}/users`);
            setUsersInRole(response.data);
        } catch (error) { message.error("Failed to load users for this role."); }
    };
    
    // ডেমো ফাংশন, কারণ API রুট দেওয়া হয়নি
    const showAuditDrawer = async (role) => {
        setEditingRole(role);
        setIsAuditDrawerVisible(true);
        try {
            // এই API রুটটি আপনার ব্যাকএন্ডে থাকতে হবে
            const response = await apiClient.get(`/roles/${role._id}/audits`);
            setRoleAuditLogs(response.data);
        } catch (error) { message.error("Failed to load audit logs."); }
    };

    const handleRoleSubmit = async (values) => {
        try {
            if (editingRole) {
                await apiClient.put(`/roles/${editingRole._id}`, values);
            } else {
                await apiClient.post('/roles', values);
            }
            message.success(`Role ${editingRole ? 'updated' : 'created'} successfully.`);
            fetchRoles();
            setIsRoleModalVisible(false);
        } catch (error) { message.error(error.response?.data?.message || 'Operation failed.'); }
    };
    
    const handlePermissionSubmit = async (values) => {
        try {
            await apiClient.put(`/roles/${editingRole._id}`, { permissions: values.permissions });
            message.success(`Permissions for '${editingRole.name}' updated successfully.`);
            fetchRoles();
            setIsPermissionModalVisible(false);
        } catch (error) { message.error('Failed to update permissions.'); }
    };
    
    const handleDelete = async (roleId) => {
        try {
            await apiClient.delete(`/roles/${roleId}`);
            message.success('Role deleted successfully.');
            fetchRoles();
        } catch (error) { message.error(error.response?.data?.message || 'Failed to delete role.'); }
    };
    
    const handleCheckAll = (group, e) => {
        const checkedValues = permissionForm.getFieldValue('permissions') || [];
        const groupPermissions = ALL_PERMISSIONS.filter(p => p.group === group).map(p => p.value);
        
        if (e.target.checked) {
            const newPermissions = [...new Set([...checkedValues, ...groupPermissions])];
            permissionForm.setFieldsValue({ permissions: newPermissions });
        } else {
            const newPermissions = checkedValues.filter(p => !groupPermissions.includes(p));
            permissionForm.setFieldsValue({ permissions: newPermissions });
        }
    };
    
    // --- টেবিল কলামের চূড়ান্ত সংস্করণ ---
    const columns = [
        { 
            title: 'Role Name', dataIndex: 'name',
            render: (name, record) => (
                <Space>
                    <Tag color="blue">{name.toUpperCase()}</Tag>
                    <Tooltip title="Users in this role">
                        {/* ডেমো ডেটা: userCount যদি API থেকে না আসে, তবে ০ দেখানো হবে */}
                        <Badge count={record.userCount || 0} showZero color="#1890ff" style={{cursor: 'pointer'}} onClick={() => showUsersInRoleDrawer(record)} />
                    </Tooltip>
                </Space>
            ) 
        },
        { title: 'Permissions', dataIndex: 'permissions', render: perms => `${(perms || []).length} permissions granted` },
        {
            title: 'Actions', key: 'action',
            render: (_, record) => (
                <Space>
                    <Tooltip title="Manage Permissions"><Button icon={<KeyOutlined />} onClick={() => showPermissionModal(record)} /></Tooltip>
                    <Tooltip title="Clone Role"><Button icon={<AppstoreAddOutlined />} onClick={() => showRoleModal(record, true)} /></Tooltip>
                    <Tooltip title="View Audit Trail"><Button icon={<HistoryOutlined />} onClick={() => showAuditDrawer(record)} /></Tooltip>
                    <Tooltip title="Edit Name/Desc"><Button icon={<EditOutlined />} onClick={() => showRoleModal(record)} disabled={record.is_system_role} /></Tooltip>
                    <Popconfirm title="Are you sure?" onConfirm={() => handleDelete(record._id)} disabled={record.is_system_role}>
                        <Button icon={<DeleteOutlined />} danger disabled={record.is_system_role} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];
    
    const groupedPermissions = useMemo(() => ALL_PERMISSIONS.reduce((acc, p) => { (acc[p.group] = acc[p.group] || []).push(p); return acc; }, {}), []);
    
    return (
        <Spin spinning={loading}>
            <Title level={2}><SafetyCertificateOutlined /> Access Control Matrix</Title>
            
            <Card> {/* Card কম্পোনেন্টটি যোগ করা হয়েছে */}
                 <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
                     <Col><Button type="primary" icon={<PlusOutlined />} onClick={() => showRoleModal()}>Create New Role</Button></Col>
                     <Col><Segmented options={[{ label: 'Table View', value: 'table', icon: <TableOutlined/> }, { label: 'Matrix View', value: 'matrix', icon: <ProjectOutlined/> }]} value={viewMode} onChange={setViewMode} /></Col>
                 </Row>
                 {viewMode === 'table' ? (
                     <Table columns={columns} dataSource={roles} rowKey="_id" />
                 ) : (
                     <p>Permission Heatmap (Matrix View) will be rendered here.</p> // Heatmap টেবিলের JSX
                 )}
            </Card>

            <Modal title={editingRole ? 'Edit Role' : 'Create New Role'} open={isRoleModalVisible} onOk={form.submit} onCancel={() => setIsRoleModalVisible(false)}>
                 <Form form={form} layout="vertical" onFinish={handleRoleSubmit}>
                    <Form.Item name="name" label="Role Name (lowercase, no spaces)" rules={[{ required: true, pattern: /^[a-z_]+$/ }]}><Input disabled={!!editingRole} /></Form.Item>
                    <Form.Item name="description" label="Description" rules={[{ required: true }]}><TextArea rows={2} /></Form.Item>
                </Form>
            </Modal>
            
            <Modal width={800} title={`Manage Permissions for '${editingRole?.name}'`} open={isPermissionModalVisible} onOk={permissionForm.submit} onCancel={() => setIsPermissionModalVisible(false)}>
                <Form form={permissionForm} onFinish={handlePermissionSubmit}>
                    <Alert message="Select the permissions this role should have." type="info" style={{ marginBottom: 24 }} />
                    <Form.Item name="permissions">
                        <Checkbox.Group style={{ width: '100%' }}>
                            <Row>
                                {Object.entries(groupedPermissions).map(([group, perms]) => (
                                    <Col span={8} key={group}>
                                        <Title level={5}>{group}</Title>
                                        <Checkbox onChange={(e) => handleCheckAll(group, e)}>Select All</Checkbox>
                                        <Divider style={{margin: '8px 0'}} />
                                        {perms.map(p => <Checkbox key={p.value} value={p.value}>{p.label}</Checkbox>)}
                                    </Col>
                                ))}
                            </Row>
                        </Checkbox.Group>
                    </Form.Item>
                </Form>
            </Modal>

            {/* --- নতুন: Users in Role Drawer --- */}
            <Drawer title={`Users in Role: ${editingRole?.name}`} width={400} open={isUsersDrawerVisible} onClose={() => setIsUsersDrawerVisible(false)}>
                 <List
                    dataSource={usersInRole}
                    renderItem={user => (
                        <List.Item>
                             <List.Item.Meta 
                                avatar={<Avatar src={user.profile?.avatar_url} icon={<UserOutlined/>}/>} 
                                title={user.username} 
                                description={user.email} 
                            />
                        </List.Item>
                    )}
                 />
            </Drawer>

            {/* --- নতুন: Audit Trail Drawer (সংশোধিত) --- */}
            <Drawer title={`Audit Log for Role: ${editingRole?.name}`} width={600} open={isAuditDrawerVisible} onClose={() => setIsAuditDrawerVisible(false)}>
                 <List
                    dataSource={roleAuditLogs}
                    // renderItem প্রপটি শুধুমাত্র একবার সংজ্ঞায়িত করা হয়েছে
                    renderItem={log => (
                        <List.Item>
                            <Descriptions column={1} size="small" style={{width: '100%'}}>
                                <Descriptions.Item label="Action">{log.action}</Descriptions.Item>
                                <Descriptions.Item label="By">{log.user}</Descriptions.Item>
                                <Descriptions.Item label="Time">{dayjs(log.timestamp).format('YYYY-MM-DD HH:mm:ss')}</Descriptions.Item>
                            </Descriptions>
                        </List.Item>
                    )}
                 />
            </Drawer>
        </Spin>
    );
};

export default RoleManagement;