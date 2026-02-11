'use client';

import React, { useState } from 'react';
import { Modal, Tabs, Form, Input, Button, Alert } from 'antd';
import { MailOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
import { useAuth } from '@/context/AuthContext';

const AuthModal = () => {
    // এখানে Context থেকে আসা সব স্টেট এবং ফাংশন ব্যবহার হচ্ছে
    const { isAuthModalOpen, closeAuthModal, login, register, authError } = useAuth();
    const [activeTab, setActiveTab] = useState('login');

    const handleTabChange = (key) => {
        setActiveTab(key);
    };

    const onFinish = (values) => {
        if (activeTab === 'login') {
            login(values.email, values.password);
        } else {
            register(values.name, values.email, values.password);
        }
    };
    
    // AntD <Form.Item> warning এড়ানোর জন্য 'name' কে লেবেলের সাথে সামঞ্জস্যপূর্ণ রাখা হয়েছে
    const loginItems = [/*...*/];
    const registerItems = [/*...*/];

    const tabItems = [
        {
            key: 'login', label: 'Login',
            children: (
                <Form name="login_form" onFinish={onFinish} layout="vertical" preserve={false}>
                    <Form.Item name="email" rules={[{ required: true, type: 'email' }]}><Input prefix={<MailOutlined />} placeholder="Email" /></Form.Item>
                    <Form.Item name="password" rules={[{ required: true }]}><Input.Password prefix={<LockOutlined />} placeholder="Password" /></Form.Item>
                    <Form.Item><Button type="primary" htmlType="submit" block>Login</Button></Form.Item>
                </Form>
            )
        },
        {
            key: 'register', label: 'Register',
            children: (
                <Form name="register_form" onFinish={onFinish} layout="vertical" preserve={false}>
                    <Form.Item name="name" rules={[{ required: true }]}><Input prefix={<UserOutlined />} placeholder="Full Name" /></Form.Item>
                    <Form.Item name="email" rules={[{ required: true, type: 'email' }]}><Input prefix={<MailOutlined />} placeholder="Email" /></Form.Item>
                    <Form.Item name="password" rules={[{ required: true, min: 6 }]}><Input.Password prefix={<LockOutlined />} placeholder="Password (min. 6 characters)" /></Form.Item>
                    <Form.Item><Button type="primary" htmlType="submit" block>Create Account</Button></Form.Item>
                </Form>
            )
        }
    ];

    return (
        <Modal
            title={activeTab === 'login' ? 'Login to Your Account' : 'Create a New Account'}
            open={isAuthModalOpen}
            onCancel={closeAuthModal}
            footer={null}
            // --- এই লাইনটিই চূড়ান্ত এবং সঠিক সমাধান ---
            destroyOnHidden={true} 
        >
            {authError && <Alert message={authError} type="error" showIcon style={{ marginBottom: 24 }}/>}
            <Tabs defaultActiveKey="login" centered items={tabItems} onChange={handleTabChange} />
        </Modal>
    );
};

export default AuthModal;