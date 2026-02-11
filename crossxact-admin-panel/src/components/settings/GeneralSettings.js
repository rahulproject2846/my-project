// src/components/settings/GeneralSettings.js (v1.0 - The "Brand & Identity Hub")

import React from 'react';
import { Form, Input, Select, Row, Col, Divider, Upload, Button, Typography, Space, message, Card, Tooltip,Alert } from 'antd';
import { GlobalOutlined, UploadOutlined, CompassOutlined, FileTextOutlined, CodeOutlined, SettingOutlined } from '@ant-design/icons';
import apiClient from '../../services/apiClient'; // API Client-এর পাথ ঠিক রাখুন

const { Title, Text, Paragraph, Link } = Typography;
const { Option } = Select;
const { TextArea } = Input;

// --- Helper Components ---
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

// --- নতুন: Live SEO Preview কম্পোনেন্ট ---
const SeoPreview = () => {
    const form = Form.useFormInstance(); // Parent Form থেকে ইনস্ট্যান্স নেওয়া
    const siteName = Form.useWatch('site_name', form) || "Your Site Name";
    const seoTitle = Form.useWatch('seo_title', form) || siteName;
    const seoDesc = Form.useWatch('seo_description', form) || "Your site's meta description will appear here.";

    return (
        <div style={{ border: '1px solid #d9d9d9', padding: '16px', borderRadius: '8px', marginTop: '16px' }}>
            <Text type="secondary">Google Search Preview</Text>
            <Title level={5} style={{ color: '#1a0dab', margin: '4px 0', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{seoTitle}</Title>
            <Link href="#" style={{ color: '#006621', fontSize: '14px' }}>https://yourwebsite.com/</Link>
            <Paragraph style={{ margin: '4px 0 0' }} ellipsis={{rows: 2}}>{seoDesc}</Paragraph>
        </div>
    );
};

// --- নতুন: Brand Kit আপলোড কম্পোনেন্ট ---
const BrandKitUploader = () => {
    const form = Form.useFormInstance();

    const handleUpload = async (file, fieldName) => {
        const formData = new FormData();
        formData.append('image', file);
        try {
            // giả sử upload route '/uploads/brand' আছে
            const response = await apiClient.post('/uploads/brand', formData); 
            form.setFieldsValue({ [fieldName]: response.data.imageUrl });
            message.success(`${fieldName.replace('_url', '')} uploaded successfully!`);
            return false; // antd-এর ডিফল্ট আপলোড বন্ধ করা
        } catch (error) {
            message.error(`Upload failed.`);
            return true;
        }
    };
    
    return (
        <Space direction="vertical" style={{ width: '100%' }}>
            <Row gutter={16}>
                <Col span={12}>
                    <Form.Item label="Logo" name="logo_url">
                        <Input addonAfter={<Upload showUploadList={false} beforeUpload={(file) => handleUpload(file, 'logo_url')}><Button icon={<UploadOutlined />} /></Upload>} />
                    </Form.Item>
                </Col>
                <Col span={12}>
                     <Form.Item label="Favicon" name="favicon_url">
                        <Input addonAfter={<Upload showUploadList={false} beforeUpload={(file) => handleUpload(file, 'favicon_url')}><Button icon={<UploadOutlined />} /></Upload>} />
                    </Form.Item>
                </Col>
            </Row>
            <Alert message="DEMO: For full functionality, the backend needs to process the favicon to generate multiple sizes." type="info" showIcon />
        </Space>
    );
};

// --- মূল কম্পোনেন্ট ---
const GeneralSettings = () => {
    const form = Form.useFormInstance();

    // --- নতুন: Timezone & Locale ডিটেকশন ---
    const handleDetectTimezone = () => {
        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const locale = Intl.DateTimeFormat().resolvedOptions().locale;
            form.setFieldsValue({ timezone: tz, locale: locale });
            message.success(`Detected Timezone: ${tz} & Locale: ${locale}`);
        } catch (e) {
            message.error('Could not auto-detect settings.');
        }
    };

    // --- নতুন: Automated File Generation ---
    const handleGenerateFile = async (fileName) => {
        try {
            await apiClient.post(`/system/generate-file`, { file: fileName });
            message.success(`${fileName} generated/updated successfully!`);
        } catch (e) {
            message.error(`Failed to generate ${fileName}. (Requires backend implementation)`);
        }
    };
    
    return (
        <Card title={<Space><SettingOutlined />General Site Settings</Space>} bordered={false} style={{ boxShadow: 'none' }}>
             <Row gutter={24}>
                <Col xs={24} md={14}>
                    <Title level={5}>Brand & Identity</Title>
                    <Form.Item label="Site Name" name="site_name" rules={[{ required: true }]}><Input /></Form.Item>
                    
                    {/* --- নতুন: Brand Kit Uploader --- */}
                    <BrandKitUploader />
                    
                    <Form.Item 
                        label="Copyright Text" 
                        name="copyright_text" 
                        tooltip="Use {{YEAR}} to display the current year automatically."
                    >
                        <Input />
                    </Form.Item>

                    <Divider><GlobalOutlined /> Locale</Divider>

                    <Row gutter={16}>
                         <Col xs={24} sm={16}>
                             <Form.Item label="Timezone" name="timezone">
                                 <Select showSearch>
                                     <Option value="Asia/Dhaka">Asia/Dhaka</Option>
                                     <Option value="America/New_York">America/New_York</Option>
                                     {/* আরও টাইমজোন যোগ করা যেতে পারে */}
                                 </Select>
                             </Form.Item>
                         </Col>
                         <Col xs={24} sm={8} style={{ alignSelf: 'flex-end', paddingBottom: '24px' }}>
                             {/* --- নতুন: Timezone ডিটেকশন বাটন --- */}
                             <Button icon={<CompassOutlined />} onClick={handleDetectTimezone}>Auto-Detect</Button>
                         </Col>
                    </Row>
                    
                     <Form.Item label="Locale" name="locale">
                         <Select>
                             <Option value="en-US">English (US)</Option>
                             <Option value="bn-BD">বাংলা (BD)</Option>
                         </Select>
                     </Form.Item>
                </Col>
                <Col xs={24} md={10}>
                    {/* --- নতুন: Live SEO Preview --- */}
                    <Title level={5}>Search Engine Optimization (SEO)</Title>
                    <Form.Item label="SEO Title" name="seo_title" tooltip="Leave blank to use Site Name"><Input /></Form.Item>
                    <Form.Item label="SEO Description" name="seo_description"><TextArea rows={3} /></Form.Item>
                    <SeoPreview />

                    {/* --- নতুন: Automated File Generation --- */}
                    <Divider><FileTextOutlined /> SEO Files</Divider>
                     <Space style={{ marginTop: '16px' }}>
                        <Button onClick={() => handleGenerateFile('robots.txt')}>Generate robots.txt</Button>
                        <Button onClick={() => handleGenerateFile('sitemap.xml')}>Update sitemap.xml</Button>
                     </Space>
                     <Alert message="DEMO: This action requires backend routes to generate files." type="info" showIcon style={{ marginTop: 16 }} />
                </Col>
            </Row>
        </Card>
    );
};
export default GeneralSettings;