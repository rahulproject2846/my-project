"use client";

import React, { useState } from 'react';
import { Typography, Button, Form, Input, Collapse, Checkbox } from 'antd';
import { motion } from 'framer-motion';
import { MailOutlined, EnvironmentOutlined, PhoneOutlined, UserOutlined, MessageOutlined } from '@ant-design/icons';
import GatewayNexusSection from '@/components/homepage/GatewayNexusSection';

const { Title, Paragraph, Text } = Typography;
const { Panel } = Collapse;

// FAQ ডেটা
const faqItems = [
    { key: '1', label: 'How long does an exchange take?', content: 'Most transactions are completed within 5-15 minutes...' },
    { key: '2', label: 'What are the fees for an exchange?', content: 'Our fees are transparent and calculated in real-time...' },
    { key: '3', label: 'Is KYC required to use your service?', content: 'No, we pride ourselves on being a KYC-free platform...' },
    { key: '4', label: 'How can I track my transaction?', content: 'You can use the unique Exchange ID provided...' },
];


const ContactClientPage = ({ gateways }) => {
    const [form] = Form.useForm();
    const [submitting, setSubmitting] = useState(false);

    const onFinish = (values) => {
        setSubmitting(true);
        console.log('Received values of form: ', values);
        setTimeout(() => {
            setSubmitting(false);
            form.resetFields();
        }, 2000);
    };
    
    return (
        <>
            {/* আপনার দেওয়া ডিজাইন অনুযায়ী কন্টাক্ট সেকশন */}
            <section className="section-container">
                <div className="contact-crystal-panel-v2">
                    {/* বাম কলাম: টেক্সট */}
                    <motion.div 
                        className="contact-info-column"
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8 }}
                    >
                        <Title level={1} className="contact-title">Contact Us <span className="highlight">Today</span></Title>
                        <Paragraph className="contact-subtitle">
                            Transform your business with cutting-edge solutions tailored to your unique challenges.
                        </Paragraph>
                        
                        <div className="info-block">
                            <MailOutlined className="info-icon" />
                            <div>
                                <Text className="info-label">How can we help you?</Text>
                                <a href="mailto:info@crossxact.com" className="info-data">info@crossxact.com</a>
                            </div>
                        </div>
                        <div className="info-block">
                             <EnvironmentOutlined className="info-icon" />
                             <div>
                                 <Text className="info-label">Connect with us today?</Text>
                                 <Text className="info-data">125 Oak Street, Springfield, IL</Text>
                             </div>
                         </div>
                         <div className="info-block">
                             <PhoneOutlined className="info-icon" />
                             <div>
                                 <Text className="info-label">Feel free to reach out anytime?</Text>
                                 <Text className="info-data">+1 (312) 555-8472</Text>
                             </div>
                         </div>
                    </motion.div>

                    {/* ডান কলাম: ফর্ম */}
                    <motion.div 
                        className="contact-form-column-v2"
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                    >
                        <Title level={3}>Get In Touch</Title>
                        <Form form={form} layout="vertical" onFinish={onFinish}>
                            
                            <Form.Item name="name" label="Enter your name*" rules={[{ required: true }]}>
                                <Input bordered={false} suffix={<UserOutlined />} />
                            </Form.Item>
                            
                            <Form.Item name="email" label="Enter your gmail*" rules={[{ required: true, type: 'email' }]}>
                                <Input bordered={false} suffix={<MailOutlined />} />
                            </Form.Item>
                            
                            <Form.Item name="message" label="Your Message" rules={[{ required: true }]}>
                                <Input.TextArea bordered={false} autoSize={{ minRows: 1 }} />
                            </Form.Item>

                            <Form.Item name="agreement" valuePropName="checked" rules={[{ validator: (_, value) => value ? Promise.resolve() : Promise.reject(new Error('Should accept agreement')) }]}>
                                <Checkbox className="custom-checkbox">I understand that my data will be hold in the privacy policy.</Checkbox>
                            </Form.Item>
                            
                            <Form.Item>
                                <Button type="primary" htmlType="submit" size="large" block loading={submitting} className="submit-button-gradient pulsating-cta">
                                    Submit
                                </Button>
                            </Form.Item>
                        </Form>
                    </motion.div>
                </div>
            </section>
            
            {/* GatewayNexusSection (CTA) */}
            <GatewayNexusSection gateways={gateways} />
            
            {/* FAQ সেকশন */}
            <section className="section-container faq-section-upgraded">
                <header className="section-header">
                    <Title level={2} className="section-title">Frequently Asked <span className="highlight">Questions</span></Title>
                    <Paragraph className="section-description">That delivers impactful gains and powerful results.</Paragraph>
                </header>
                <Collapse accordion ghost expandIconPosition="end">
                    {faqItems.map(item => (
                        <Panel header={item.label} key={item.key} className="faq-crystal-item">
                            <Paragraph>{item.content}</Paragraph>
                        </Panel>
                    ))}
                </Collapse>
            </section>
        </>
    );
};

export default ContactClientPage;