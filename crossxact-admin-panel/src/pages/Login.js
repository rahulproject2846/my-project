// src/pages/Login.js (চূড়ান্ত, সংশোধিত ও নির্ভুল সংস্করণ)

import React, { useState, useCallback } from 'react'; // useState এবং useCallback যোগ করা হয়েছে
import { useNavigate } from 'react-router-dom'; // useNavigate যোগ করা হয়েছে
import { Card, Form, Input, Button, Checkbox, Typography, message, Spin, Alert } from 'antd'; // Alert, Spin যোগ করা হয়েছে
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import apiClient from '../services/apiClient'; // apiClient যোগ করা হয়েছে

const { Title } = Typography;

const Login = () => {
    // State definitions for loading and error
    const [loading, setLoading] = useState(false); // setLoading এর জন্য loading state
    const [error, setError] = useState('');     // setError এর জন্য error state
    const navigate = useNavigate();             // navigate এর জন্য useNavigate hook

    // onFinish function wrapped in useCallback for performance
    const onFinish = useCallback(async (values) => {
        setLoading(true);
        setError(''); // Clear previous errors

        try {
            const response = await apiClient.post('/auth/login', {
                email: values.email,
                password: values.password,
            });

            const { token, user } = response.data;

            console.log("User object received from backend:", user);

            if (user && Array.isArray(user.roles) && user.roles.length > 0) {
                // Check if user has 'admin' or 'super-admin' role
                if (user.roles.includes('admin') || user.roles.includes('super-admin')) {
                    localStorage.setItem('token', token);
                    localStorage.setItem('user', JSON.stringify(user));
                    
                    message.success('Login successful! Redirecting...');
                    
                    setTimeout(() => {
                        navigate('/dashboard');
                    }, 100);

                } else {
                    setError('Access Denied. You do not have administrator privileges.');
                    console.error('Login rejected: User has roles, but not admin/super-admin.', user.roles);
                }

            } else {
                setError('Login failed: User data is corrupted or missing roles.');
                console.error('Login rejected: User object or roles array is invalid.', user);
            }

        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Login failed. Please check your credentials.';
            setError(errorMessage);
            console.error('Login API error:', err.response || err);
        } finally {
            setLoading(false);
        }
    }, [navigate]); // navigate is a stable function, so it's safe to include here

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: '#f0f2f5' }}>
            <Spin spinning={loading} size="large">
                <Card style={{ width: 400, padding: 20, borderRadius: '8px', boxShadow: '0 4px 8px rgba(0, 0, 0, 0.1)' }}>
                    <div style={{ textAlign: 'center', marginBottom: 24 }}>
                        <Title level={3}>Admin Login</Title>
                    </div>
                    {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 24 }} />}
                    <Form
                        name="normal_login"
                        className="login-form"
                        initialValues={{ remember: true }}
                        onFinish={onFinish}
                    >
                        <Form.Item
                            name="email"
                            rules={[{ required: true, message: 'Please input your Email!' }, { type: 'email', message: 'Please enter a valid email!' }]}
                        >
                            <Input prefix={<UserOutlined className="site-form-item-icon" />} placeholder="Email" />
                        </Form.Item>
                        <Form.Item
                            name="password"
                            rules={[{ required: true, message: 'Please input your Password!' }]}
                        >
                            <Input
                                prefix={<LockOutlined className="site-form-item-icon" />}
                                type="password"
                                placeholder="Password"
                            />
                        </Form.Item>
                        <Form.Item>
                            <Form.Item name="remember" valuePropName="checked" noStyle>
                                <Checkbox>Remember me</Checkbox>
                            </Form.Item>
                            <a className="login-form-forgot" href="#" style={{ float: 'right' }}>
                                Forgot password
                            </a>
                        </Form.Item>

                        <Form.Item>
                            <Button type="primary" htmlType="submit" className="login-form-button" block loading={loading}>
                                Log in
                            </Button>
                        </Form.Item>
                    </Form>
                </Card>
            </Spin>
        </div>
    );
};

export default Login;
