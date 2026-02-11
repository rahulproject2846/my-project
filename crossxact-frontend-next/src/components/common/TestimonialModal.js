// src/components/common/TestimonialModal.js

'use client'; // মডাল একটি ক্লায়েন্ট কম্পোনেন্ট

import React, { useState } from 'react';
import { Modal, Form, Input, Button, Rate, Spin, Alert } from 'antd';
import { useTranslation } from 'react-i18next';
import apiClient from '@/services/apiClient';

const TestimonialModal = ({ isOpen, onClose, exchangeId }) => {
    const { t } = useTranslation();
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = async (values) => {
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            const payload = { ...values, exchange: exchangeId };
            await apiClient.post('/testimonials', payload);
            setSuccess('Thank you for your feedback!');
            form.resetFields();
            setTimeout(() => {
                onClose();
                setSuccess('');
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit testimonial.');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        form.resetFields();
        onClose();
    };

    return (
        <Modal
            title={t('leaveTestimonial', 'Leave a Testimonial')}
            open={isOpen}
            onCancel={handleCancel}
            footer={null} // ফুটার আমরা কাস্টম তৈরি করব
        >
            <Spin spinning={loading}>
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        name="rating"
                        label="Rating"
                        rules={[{ required: true, message: 'Please provide a rating!' }]}
                    >
                        <Rate />
                    </Form.Item>
                    <Form.Item
                        name="comment"
                        label="Comment"
                        rules={[{ required: true, message: 'Please leave a comment!' }]}
                    >
                        <Input.TextArea rows={4} />
                    </Form.Item>
                    
                    {error && <Alert message={error} type="error" showIcon style={{ marginBottom: '16px' }} />}
                    {success && <Alert message={success} type="success" showIcon style={{ marginBottom: '16px' }} />}
                    
                    <Form.Item>
                        <Button type="primary" htmlType="submit" block loading={loading}>
                            Submit Feedback
                        </Button>
                    </Form.Item>
                </Form>
            </Spin>
        </Modal>
    );
};

// **গুরুত্বপূর্ণ পরিবর্তন:** কম্পোনেন্টটিকে এক্সপোর্ট করা হচ্ছে
export default TestimonialModal;