// src/pages/Settings.js (v2.0 - THE ULTIMATE MODULAR CONTROL HUB)

import React, { useEffect, useState, useCallback } from 'react';
import {
    Tabs, Form, Button, Spin, message, Space,
    Row, Col, Typography, Card // Card কম্পোনেন্টটি এখানে যোগ করা হয়েছে
} from 'antd';
import {
    SaveOutlined, ReloadOutlined, SettingOutlined, SecurityScanOutlined, 
    BgColorsOutlined, InteractionOutlined, MailOutlined, ApiOutlined, 
    DatabaseOutlined
} from '@ant-design/icons';
import apiClient from '../services/apiClient';
import { useTheme } from '../context/ThemeContext'; // ThemeContext-এর পাথ নিশ্চিত করুন

// --- মডুলার ট্যাব কম্পোনেন্টগুলো ইম্পোর্ট করা হলো ---
import GeneralSettings from '../components/settings/GeneralSettings';
import AppearanceSettings from '../components/settings/AppearanceSettings';
import SecuritySettings from '../components/settings/SecuritySettings';
// নিচেরগুলো আপাতত Placeholder হিসেবে তৈরি করুন
// import ExchangeSettings from '../components/settings/ExchangeSettings';
 import NotificationSettings from '../components/settings/NotificationSettings';
 import IntegrationSettings from '../components/settings/IntegrationSettings';
 import SystemToolSettings from '../components/settings/SystemToolSettings';
 import ApiAccessSettings from '../components/settings/ApiAccessSettings';

// --- চূড়ান্ত সমাধান: Typography থেকে Title এবং Text নেওয়া হলো ---
const { Title, Text } = Typography;

const Settings = () => {
    const [loading, setLoading] = useState(true);
    const [isDirty, setIsDirty] = useState(false); // ফর্ম পরিবর্তন হয়েছে কিনা
    const [form] = Form.useForm();
    const { reloadTheme } = useTheme(); // থিম রিলোড করার ফাংশন

    // ডেটা ফেচ করার ফাংশন
    const fetchSettings = useCallback(async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/settings');
            if (response.data) {
                // Nested অবজেক্টকে একটি single level অবজেক্টে পরিণত করা হচ্ছে
                const flatSettings = Object.values(response.data).reduce((acc, curr) => ({ ...acc, ...curr }), {});
                
                // Switch কম্পোনেন্টের জন্য boolean মান সেট করা হচ্ছে
                const processedSettings = {
                    ...flatSettings,
                    theme_mode: flatSettings.theme_mode === 'dark',
                };

                form.setFieldsValue(processedSettings);
            }
        } catch (error) { 
            message.error('Failed to load settings.'); 
        } finally { 
            setLoading(false); 
            setIsDirty(false); // লোড হওয়ার পর isDirty false হবে
        }
    }, [form]);

    useEffect(() => { 
        fetchSettings(); 
    }, [fetchSettings]);

    // ফর্ম সেভ করার হ্যান্ডলার
    const onFinish = useCallback(async (values) => {
        setLoading(true);
        try {
            // ডেটাকে আবার nested অবজেক্টে পরিণত করা হচ্ছে, যেমনটি ব্যাকএন্ড আশা করে
            const structuredValues = {
                general: { site_name: values.site_name /* ... general fields */ },
                appearance: { 
                    theme_mode: values.theme_mode ? 'dark' : 'light',
                    primary_color: typeof values.primary_color === 'object' ? values.primary_color.toHexString() : values.primary_color,
                    // ... appearance fields
                },
                security: { maintenance_mode: values.maintenance_mode /* ... security fields */ },
                // ... অন্যান্য সেকশন ...
            };
            
            await apiClient.put('/settings', structuredValues);
            message.success('Settings saved successfully!');
            await reloadTheme();
            setIsDirty(false);
        } catch (error) { 
            message.error(error.response?.data?.message || 'Failed to save settings.'); 
        } finally { 
            setLoading(false); 
        }
    }, [reloadTheme]);

    // ফর্মের যেকোনো মান পরিবর্তন হলে isDirty-কে true করা
    const handleValuesChange = () => {
        if (!isDirty) setIsDirty(true);
    };
    
    // সমস্ত ট্যাব আইটেমের সংজ্ঞা
    const tabItems = [
        { key: 'general', label: <><SettingOutlined /> General</>, children: <GeneralSettings /> },
        { key: 'appearance', label: <><BgColorsOutlined /> Appearance</>, children: <AppearanceSettings /> },
        { key: 'security', label: <><SecurityScanOutlined /> Security</>, children: <SecuritySettings /> },
        
        // --- নিচের ট্যাবগুলো placeholder হিসেবে আছে, ভবিষ্যতে ইমপ্লিমেন্ট করা হবে ---
        // { key: 'exchange', label: <><InteractionOutlined /> Exchange</>, children: <ExchangeSettings /> },
         { key: 'notifications', label: <><MailOutlined /> Notifications</>, children: <NotificationSettings /> },
         { key: 'integrations', label: <><ApiOutlined /> Integrations</>, children: <IntegrationSettings /> },
         { key: 'system_tools', label: <><DatabaseOutlined /> System Tools</>, children: <SystemToolSettings /> },
         { key: 'api_access', label: <><ApiOutlined /> API Access</>, children: <ApiAccessSettings /> },
    ];

    return (
        <div style={{ padding: '24px' }}>
            <Spin spinning={loading}>
                <Form 
                    form={form} 
                    layout="vertical" 
                    onFinish={onFinish} 
                    onValuesChange={handleValuesChange}
                >
                    <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
                        <Col>
                            <Title level={2} style={{ margin: 0 }}>System Control Hub</Title>
                            <Text type="secondary">Manage all global settings for your application.</Text>
                        </Col>
                        {/* Save বাটন এখন floating বা sticky থাকবে */}
                        <Col>
                             <Space>
                                 <Button 
                                     onClick={fetchSettings} 
                                     icon={<ReloadOutlined />} 
                                     disabled={!isDirty || loading}
                                 >
                                     Discard Changes
                                 </Button>
                                 <Button 
                                     type="primary" 
                                     htmlType="submit" 
                                     loading={loading} 
                                     disabled={!isDirty || loading} 
                                     icon={<SaveOutlined />}
                                 >
                                     Save All Settings
                                 </Button>
                             </Space>
                        </Col>
                    </Row>
                    
                    <Tabs 
                        defaultActiveKey="general" 
                        items={tabItems} 
                        // ট্যাব পরিবর্তন হলে isDirty যেন true না হয়
                        onChange={() => {}}
                    />
                </Form>
            </Spin>
        </div>
    );
};

export default Settings;