"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Typography, Form, Input, Button, Rate, Spin, List, Tag, Empty, message } from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '@/services/apiClient';
import dayjs from 'dayjs';
import './page.css';

const { Title, Paragraph, Text } = Typography;

// --- Main Page Component ---
const TestimonialsPage = () => {
    const [form] = Form.useForm();
    const [eligibleTxs, setEligibleTxs] = useState([]);
    const [pastTestimonials, setPastTestimonials] = useState([]);
    const [selectedTxId, setSelectedTxId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submissionSuccess, setSubmissionSuccess] = useState(false);

    // --- ডেটা আনার জন্য অপ্টিমাইজড ফাংশন ---
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [eligibleRes, pastRes] = await Promise.all([
                apiClient.get('/transactions/my-eligible-testimonials'),
                apiClient.get('/testimonials/my-testimonials')
            ]);
            
            const eligibleData = eligibleRes.data || [];
            setEligibleTxs(eligibleData);
            setPastTestimonials(pastRes.data || []);

            // যদি কোনো নতুন ট্রানজেকশন না থাকে অথবা নির্বাচিত আইটেমটি আর যোগ্য না থাকে
            if (eligibleData.length > 0) {
                 const firstTx = eligibleData[0];
                 setSelectedTxId(firstTx.exchange_id);
                 form.setFieldsValue({ exchange_id: firstTx.exchange_id, rating: 5, comment: '' });
            } else {
                setSelectedTxId(null); // তালিকা খালি হলে সিলেকশন রিসেট করা
            }

        } catch (error) {
            message.error("Failed to load testimonial data.");
        } finally {
            setLoading(false);
        }
    }, [form]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // ফর্ম সাবমিট করার চূড়ান্ত হ্যান্ডলার
    const onFinish = async (values) => {
        setSubmitting(true);
        try {
            await apiClient.post('/testimonials/submit', {
                exchange_id: selectedTxId,
                rating: values.rating,
                comment: values.comment
            });
            setSubmissionSuccess(true);
            // ডেটা পুনরায় লোড করা যাতে তালিকাগুলো (eligible এবং past) আপ-টু-ডেট থাকে
            await fetchData(); 
            form.resetFields();
        } catch (error) {
            message.error(error.response?.data?.message || "Failed to submit feedback.");
        } finally {
            setSubmitting(false);
        }
    };

    // স্ট্যাটাসের জন্য রঙ
    const getStatusTag = (status) => {
        if (status === 'approved') return <Tag color="success">Approved</Tag>;
        if (status === 'rejected') return <Tag color="error">Rejected</Tag>;
        return <Tag color="processing">Pending</Tag>;
    };

    // <Spin>-কে একটি র‍্যাপার হিসেবে ব্যবহার করুন
if (loading) {
    return (
        <div className="page-loading">
            <Spin tip="Loading Testimonials..." size="large">
                {/* Spin-এর ভেতরে খালি কন্টেন্ট রাখলেও tip কাজ করবে */}
                <div style={{ padding: 50 }} /> 
            </Spin>
        </div>
    );
}

    return (
        <div>
            <Title level={2} className="page-header-title">My Testimonials</Title>
            <Paragraph type="secondary">Share your experience to help us improve and to guide other users.</Paragraph>
            
            <div className="testimonial-layout-grid">
                {/* --- বাম প্যানেল: Eligible Exchanges --- */}
                <motion.div 
                    className="crystal-pane eligible-txs-pane"
                    initial={{opacity: 0, x: -30}} animate={{opacity: 1, x: 0}} transition={{duration: 0.5}}
                >
                    <Title level={4}>Leave Feedback For</Title>
                    {eligibleTxs.length > 0 ? (
                        <List
                            dataSource={eligibleTxs}
                            renderItem={item => (
                                <List.Item
                                    className={`eligible-tx-item ${selectedTxId === item.exchange_id ? 'selected' : ''}`}
                                    onClick={() => {
                                        setSelectedTxId(item.exchange_id);
                                        form.setFieldsValue({ exchange_id: item.exchange_id, rating: 5, comment: '' });
                                        setSubmissionSuccess(false);
                                    }}
                                >
                                    <Text strong>{item.exchange_id}</Text>
                                    <Text type="secondary">{dayjs(item.createdAt).format('DD MMM YYYY')}</Text>
                                </List.Item>
                            )}
                        />
                    ) : (
                        <Empty description="No new exchanges eligible for feedback." />
                    )}
                </motion.div>

                {/* --- ডান প্যানেল: The Composer Form --- */}
                <motion.div 
                    className="crystal-pane feedback-form-pane"
                    initial={{opacity: 0, x: 30}} animate={{opacity: 1, x: 0}} transition={{duration: 0.5, delay: 0.1}}
                >
                     <AnimatePresence mode="wait">
                         {submissionSuccess ? (
                             <motion.div key="success" className="submission-success-view" initial={{opacity: 0, scale: 0.8}} animate={{opacity: 1, scale: 1}}>
                                 <Title level={3}>Thank You!</Title>
                                 <Paragraph>Your feedback has been submitted for review.</Paragraph>
                                 {/* "Write Another" বাটনটি এখন আর প্রয়োজন নেই কারণ তালিকা অটো-সিলেক্টেড থাকবে */}
                             </motion.div>
                         ) : selectedTxId ? (
                             <motion.div key="form" initial={{opacity: 0}} animate={{opacity: 1}}>
                                 <Title level={4}>Write Your Feedback</Title>
                                 <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ rating: 5 }}>
                                     <Form.Item label="For Exchange ID">
                                         <Input readOnly value={selectedTxId} />
                                     </Form.Item>
                                     <Form.Item label="Your Rating" name="rating" rules={[{ required: true }]}>
                                         <Rate />
                                     </Form.Item>
                                     <Form.Item label="Your Comment" name="comment" rules={[{ required: true }]}>
                                         <Input.TextArea rows={5} placeholder="Tell us about your experience..." />
                                     </Form.Item>
                                     <Form.Item>
                                         <Button type="primary" htmlType="submit" loading={submitting} block>Submit Feedback</Button>
                                     </Form.Item>
                                 </Form>
                             </motion.div>
                         ) : (
                              <motion.div key="placeholder" className="form-placeholder-view" initial={{opacity: 0}} animate={{opacity: 1}}>
                                  <Title level={4}>Ready for Your Feedback</Title>
                                  <Paragraph type="secondary">It looks like you've shared feedback for all recent exchanges. Thank you!</Paragraph>
                              </motion.div>
                         )}
                     </AnimatePresence>
                </motion.div>
            </div>

            {/* --- Past Echoes Section --- */}
            <div className="crystal-pane past-testimonials-section">
                <Title level={4}>Your Past Feedback</Title>
                <List
                    dataSource={pastTestimonials}
                    renderItem={item => (
                        <List.Item>
                            <List.Item.Meta
                                title={<Text strong>{item.exchange_id}</Text>}
                                description={`"${item.comment}"`}
                            />
                            <div className="past-testimonial-meta">
                                <Rate value={item.rating} disabled />
                                {getStatusTag(item.status)}
                            </div>
                        </List.Item>
                    )}
                    locale={{emptyText: "You haven't submitted any feedback yet."}}
                />
            </div>
        </div>
    );
};
export default TestimonialsPage;