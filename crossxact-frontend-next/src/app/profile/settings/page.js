"use client";

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { 
    Segmented, Form, Input, Button, Spin, Avatar, Upload, message, Typography, 
    Switch, Modal, Steps, Table, Popconfirm, Row, Col, DatePicker
} from 'antd';
import { 
    UserOutlined, EditOutlined, LockOutlined, SafetyCertificateOutlined, MailOutlined, 
    PhoneOutlined, QrcodeOutlined, GlobalOutlined, LogoutOutlined, UploadOutlined, DeleteOutlined, InboxOutlined
} from '@ant-design/icons';
import apiClient from '@/services/apiClient';
import dayjs from 'dayjs';
import './page.css';

const { Title, Paragraph, Text } = Typography;
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

// =================================================================
// সাব-কম্পোনেন্ট: Profile Settings (আগের মতোই)
// =================================================================
const ProfileSettings = () => {
    // ... আপনার আগের সম্পূর্ণ কোডটি এখানে থাকবে ...
    const { user, setUser } = useAuth();
    const [form] = Form.useForm();
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (user) {
            form.setFieldsValue({
                ...user.profile,
                email: user.email,
                username: user.username,
                number: user.profile?.phone?.number,
            });
        }
    }, [user, form]);

    const onFinish = async (values) => {
        try {
            const payload = {
                full_name: values.full_name,
                phone_number: values.number,
            };
            const { data: updatedUser } = await apiClient.put('/users/profile/details', payload);
            setUser(updatedUser);
            message.success('Profile updated successfully!');
        } catch (error) {
            message.error(error.response?.data?.message || 'Failed to update profile.');
        }
    };

    const handleAvatarUpload = async (options) => {
        const { file, onSuccess, onError } = options;
        const formData = new FormData();
        formData.append('image', file);
        setUploading(true);
        try {
            await apiClient.post('/uploads/avatar', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            const { data: updatedUser } = await apiClient.get('/auth/me');
            setUser(updatedUser);
            onSuccess(null, file);
            message.success('Avatar updated successfully!');
        } catch (error) {
            onError(error);
            message.error('Avatar upload failed.');
        } finally {
            setUploading(false);
        }
    };

    const handleRemoveAvatar = async () => {
        try {
            await apiClient.delete('/users/profile/avatar');
            const { data: updatedUser } = await apiClient.get('/auth/me');
            setUser(updatedUser);
            message.success('Avatar removed successfully!');
        } catch (error) {
            message.error('Failed to remove avatar.');
        }
    };

    return (
        <div className="settings-pane">
            <Title level={3}>Public Profile</Title>
            <Paragraph type="secondary">This information will be displayed publicly.</Paragraph>
            <div className="profile-edit-layout">
                <div className="avatar-uploader">
                    <Avatar size={128} src={user.profile?.avatar_url ? `${BACKEND_URL}${user.profile.avatar_url}` : null} icon={<UserOutlined />} />
                    <Upload
                        customRequest={handleAvatarUpload}
                        showUploadList={false}
                        accept="image/png, image/jpeg"
                    >
                        <Button icon={<UploadOutlined />} style={{marginTop: 16}} loading={uploading}>Change Avatar</Button>
                    </Upload>
                    {user.profile?.avatar_url && (
                         <Popconfirm title="Are you sure you want to remove your avatar?" onConfirm={handleRemoveAvatar}>
                            <Button icon={<DeleteOutlined />} danger type="link">Remove</Button>
                        </Popconfirm>
                    )}
                </div>
                <Form form={form} layout="vertical" onFinish={onFinish}>
                    <Form.Item label="Username" name="username"><Input size="large" prefix={<UserOutlined />} disabled /></Form.Item>
                    <Form.Item label="Email Address" name="email"><Input size="large" prefix={<MailOutlined />} disabled /></Form.Item>
                    <Form.Item label="Full Name" name="full_name"><Input size="large" prefix={<UserOutlined />} /></Form.Item>
                    <Form.Item label="Phone Number" name="number"><Input size="large" prefix={<PhoneOutlined />} /></Form.Item>
                    <Form.Item>
                        <Button type="primary" htmlType="submit">Save Changes</Button>
                    </Form.Item>
                </Form>
            </div>
        </div>
    );
};
// =================================================================
// সাব-কম্পোনেন্ট: Security Settings
// =================================================================
const SecuritySettings = () => {
    const [passwordForm] = Form.useForm();
    const [is2FAModalVisible, setIs2FAModalVisible] = useState(false);
    
    const activeSessions = [
        { key: '1', device: 'Chrome on Windows', ip: '103.22.44.11', location: 'Dhaka, BD', last_active: 'Current Session' },
        { key: '2', device: 'Safari on iPhone', ip: '192.168.1.5', location: 'Khulna, BD', last_active: '2 hours ago' },
    ];

    const handlePasswordChange = async (values) => {
        try {
            await apiClient.put('/users/profile/change-password', values);
            message.success('Password changed successfully!');
            passwordForm.resetFields();
        } catch (error) {
            message.error(error.response?.data?.message || 'Failed to change password.');
        }
    };

    return (
        <div className="settings-pane">
            <Title level={3}>Account Security</Title>
            <Paragraph type="secondary">Manage your password, two-factor authentication, and active sessions.</Paragraph>
            
            <div className="settings-block">
                <Title level={4}>Change Password</Title>
                <Form form={passwordForm} layout="vertical" onFinish={handlePasswordChange}>
                    <Form.Item label="Current Password" name="currentPassword" rules={[{ required: true, message: 'Please input your current password!' }]}><Input.Password size="large" /></Form.Item>
                    <Form.Item label="New Password" name="newPassword" rules={[{ required: true, message: 'Please input your new password!' }]}><Input.Password size="large" /></Form.Item>
                    <Form.Item><Button type="primary" htmlType="submit">Update Password</Button></Form.Item>
                </Form>
            </div>
            
            <div className="settings-block">
                <Title level={4}>Two-Factor Authentication (2FA)</Title>
                <div className="two-factor-control">
                    <Paragraph style={{marginBottom: 0}}>Secure your account with an extra layer of protection.</Paragraph>
                    <Switch onChange={(checked) => checked && setIs2FAModalVisible(true)} />
                </div>
            </div>

            <div className="settings-block">
                 <Title level={4}>Active Sessions</Title>
                 <Table 
                    dataSource={activeSessions}
                    pagination={false}
                    columns={[
                        { title: 'Device', dataIndex: 'device', key: 'device' },
                        { title: 'Location', dataIndex: 'location', key: 'location' },
                        { title: 'Last Active', dataIndex: 'last_active', key: 'last_active' },
                        { title: 'Action', key: 'action', render: (_, record) => record.last_active !== 'Current Session' ? <Popconfirm title="Log out from this device?"><Button danger size="small">Log Out</Button></Popconfirm> : <Text type="success">Active</Text> }
                    ]}
                 />
            </div>

            <Modal title="Setup Two-Factor Authentication" open={is2FAModalVisible} onCancel={() => setIs2FAModalVisible(false)} footer={null}>
                {/* 2FA Modal Content */}
            </Modal>
        </div>
    );
};

// =================================================================
// সাব-কম্পোনেন্ট: KYC Verification (সংশোধিত সংস্করণ)
// =================================================================
const VerificationSettings = () => {
    const { user, setUser } = useAuth();
    const [currentStep, setCurrentStep] = useState(0);
    const [kycData, setKycData] = useState({});
    const [fileLists, setFileLists] = useState({
        national_id_front: [],
        national_id_back: [],
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (user?.kyc_status === 'PENDING_REVIEW' || user?.kyc_status === 'VERIFIED') {
            setCurrentStep(3); // Review/Verified Step
        }
    }, [user]);

    const handleNextStep = (values) => {
        setKycData(prev => ({ ...prev, ...values }));
        setCurrentStep(prev => prev + 1);
    };

    const handlePrevStep = () => {
        setCurrentStep(prev => prev - 1);
    };

    const handleFileUpload = async (options, docType) => {
        const { file, onSuccess, onError } = options;
        const formData = new FormData();
        formData.append('file', file);
        try {
            const { data } = await apiClient.post('/uploads/kyc', formData);
            setFileLists(prev => ({ ...prev, [docType]: [{ uid: file.uid, name: file.name, status: 'done', url: data.fileUrl }] }));
            setKycData(prev => ({ ...prev, [docType]: data.fileUrl }));
            onSuccess();
            message.success(`${file.name} uploaded successfully.`);
        } catch (error) {
            onError(error);
            message.error(`${file.name} upload failed.`);
        }
    };

    const handleFinalSubmit = async () => {
        setSubmitting(true);
        try {
            const finalPayload = {
                ...kycData,
                // --- সমাধান: kycData.date_of_birth এখন একটি dayjs অবজেক্ট, তাই সরাসরি toISOString() ব্যবহার করা হচ্ছে ---
                date_of_birth: kycData.date_of_birth.toISOString(),
            };
            const { data: updatedUser } = await apiClient.post('/users/kyc/submit', finalPayload);
            setUser(updatedUser);
            message.success('Your verification documents have been submitted for review!');
            setCurrentStep(3);
        } catch (error) {
            message.error('Submission failed. Please check your details and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
         <div className="settings-pane">
            <Title level={3}>Identity Verification (KYC)</Title>
            <Paragraph type="secondary">Verify your identity to increase your transaction limits.</Paragraph>
            <Steps current={currentStep} style={{margin: '32px 0'}}>
                <Steps.Step title="Personal Details" />
                <Steps.Step title="Address" />
                <Steps.Step title="Documents" />
                <Steps.Step title="Review" />
            </Steps>
            <div className="kyc-content">
                {currentStep === 0 && (
                    <Form 
                        layout="vertical" 
                        onFinish={handleNextStep} 
                        // --- সমাধান: DatePicker-কে dayjs অবজেক্ট দেওয়ার জন্য initialValues পরিবর্তন করা হয়েছে ---
                        initialValues={{
                            ...user.profile,
                            date_of_birth: user.profile?.date_of_birth ? dayjs(user.profile.date_of_birth) : null
                        }}
                    >
                       <Title level={5}>Step 1: Personal Details</Title>
                       <Form.Item name="full_name" label="Full Legal Name" rules={[{required: true}]}><Input /></Form.Item>
                       <Form.Item name="date_of_birth" label="Date of Birth" rules={[{required: true}]}><DatePicker style={{width: '100%'}} /></Form.Item>
                       <Button type="primary" htmlType="submit">Save & Next</Button>
                    </Form>
                )}
                {currentStep === 1 && (
                    <Form layout="vertical" onFinish={handleNextStep} initialValues={user.profile?.address}>
                        <Title level={5}>Step 2: Address Information</Title>
                        <Form.Item name="street" label="Street Address" rules={[{required: true}]}><Input /></Form.Item>
                        <Form.Item name="city" label="City" rules={[{required: true}]}><Input /></Form.Item>
                        <Form.Item name="country" label="Country" rules={[{required: true}]}><Input /></Form.Item>
                        <Button onClick={handlePrevStep}>Back</Button>
                        <Button type="primary" htmlType="submit" style={{marginLeft: 8}}>Save & Next</Button>
                    </Form>
                )}
                {currentStep === 2 && (
                    <div>
                        <Title level={5}>Step 3: Upload Documents</Title>
                        <Row gutter={16}>
                            <Col span={12}>
                                <Paragraph>National ID (Front)</Paragraph>
                                <Upload.Dragger 
                                    customRequest={(options) => handleFileUpload(options, 'national_id_front')}
                                    fileList={fileLists.national_id_front}
                                    multiple={false}
                                    maxCount={1}
                                >
                                    <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                                    <p className="ant-upload-text">Click or drag NID front side here</p>
                                </Upload.Dragger>
                            </Col>
                             <Col span={12}>
                                <Paragraph>National ID (Back)</Paragraph>
                                <Upload.Dragger 
                                    customRequest={(options) => handleFileUpload(options, 'national_id_back')}
                                    fileList={fileLists.national_id_back}
                                    multiple={false}
                                    maxCount={1}
                                >
                                    <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                                    <p className="ant-upload-text">Click or drag NID back side here</p>
                                </Upload.Dragger>
                            </Col>
                        </Row>
                        <div style={{marginTop: '24px'}}>
                            <Button onClick={handlePrevStep}>Back</Button>
                            <Button type="primary" onClick={handleFinalSubmit} loading={submitting} style={{marginLeft: 8}}>Submit for Verification</Button>
                        </div>
                    </div>
                )}
                {currentStep === 3 && (
                    <div style={{textAlign: 'center', padding: '40px 0'}}>
                        <Spin size="large" />
                        <Title level={4} style={{marginTop: 24}}>
                            {user?.kyc_status === 'VERIFIED' ? 'Your Account is Verified!' : 'Your documents are under review.'}
                        </Title>
                        <Paragraph>
                            {user?.kyc_status === 'VERIFIED' ? 'You can now enjoy higher transaction limits.' : 'We will notify you once the verification process is complete.'}
                        </Paragraph>
                    </div>
                )}
            </div>
        </div>
    );
};

// =================================================================
// মূল Settings Page কম্পোনেন্ট
// =================================================================
const SettingsPage = () => {
    const { user, loading } = useAuth();
    const [activeTab, setActiveTab] = useState('Profile');

    if (loading || !user) {
        return <div className="page-loading"><Spin /></div>;
    }
    
    return (
        <div>
            <Title level={2} className="page-header-title">Settings</Title>
            <Segmented 
                options={[
                    { label: 'Profile', value: 'Profile', icon: <UserOutlined /> },
                    { label: 'Security', value: 'Security', icon: <LockOutlined /> },
                    { label: 'Verification', value: 'Verification', icon: <SafetyCertificateOutlined /> }
                ]} 
                value={activeTab}
                onChange={setActiveTab}
                size="large"
                block
            />
            <div className="settings-content-container">
                {activeTab === 'Profile' && <ProfileSettings />}
                {activeTab === 'Security' && <SecuritySettings />}
                {activeTab === 'Verification' && <VerificationSettings />}
            </div>
        </div>
    );
};

export default SettingsPage;
