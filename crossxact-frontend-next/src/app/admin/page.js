"use client";

import React, {useState, useEffect } from 'react';
import { Collapse, Form, Input, Switch, Button, Spin, message, ColorPicker, Select, Upload } from 'antd';
import { SaveOutlined, UploadOutlined } from '@ant-design/icons';
import apiClient from '@/services/apiClient'; // আপনার API ক্লায়েন্ট
import './page.css';

const { Panel } = Collapse;
const { TextArea } = Input;
const { Option } = Select;

const SettingsPage = () => {
    const [loading, setLoading] = useState(true);
    const [settings, setSettings] = useState({});
    const [form] = Form.useForm();

    // প্রাথমিক সেটিংস লোড করার জন্য
    useEffect(() => {
        setLoading(true);
        apiClient.get('/settings/admin/all')
            .then(response => {
                setSettings(response.data || {});
                // antd ফর্মকে পপুলেট করার জন্য
                form.setFieldsValue(response.data);
            })
            .catch(error => {
                message.error('Failed to load settings.');
            })
            .finally(() => {
                setLoading(false);
            });
    }, [form]);

    // সেটিংস সেভ করার জন্য
    const handleSave = async (groupName) => {
        try {
            const values = await form.validateFields();
            // শুধুমাত্র নির্দিষ্ট গ্রুপের ডেটা পাঠানো যেতে পারে
            const settingsToUpdate = { [groupName]: values[groupName] };
            
            await apiClient.put('/settings/admin/update', settingsToUpdate);
            message.success(`${groupName.charAt(0).toUpperCase() + groupName.slice(1)} settings saved successfully!`);
        } catch (error) {
            message.error('Failed to save settings.');
        }
    };

    if (loading) {
        return <div className="settings-loading"><Spin size="large" /></div>;
    }

    // প্রতিটি গ্রুপের জন্য আলাদা Save বাটন সহ Panel Header
    const getPanelHeader = (title, groupName) => (
        <div className="panel-header">
            <span>{title}</span>
            <Button 
                icon={<SaveOutlined />} 
                onClick={(e) => { e.stopPropagation(); handleSave(groupName); }}
            >
                Save
            </Button>
        </div>
    );

    return (
        <div className="settings-page-container">
            <h1 className="page-title">Website Settings</h1>
            
            <Form form={form} layout="vertical">
                <Collapse accordion className="settings-collapse">
                    
                    {/* সেকশন ১: General Settings */}
                    <Panel header={getPanelHeader("General Settings", "general")} key="1">
                        <Form.Item label="Site Title" name={['general', 'site_name']}>
                            <Input placeholder="e.g., CrossXact" />
                        </Form.Item>
                        <Form.Item label="Copyright Text" name={['general', 'copyright_text']}>
                            <TextArea rows={2} placeholder="© 2025 Your Company. All rights reserved." />
                        </Form.Item>
                        <Form.Item label="Maintenance Mode" name={['general', 'maintenance_mode']} valuePropName="checked">
                            <Switch />
                        </Form.Item>
                        {/* Logo & Favicon আপলোডার এখানে যোগ করা যেতে পারে */}
                    </Panel>

                    {/* সেকশন ২: Appearance & Theming */}
                    <Panel header={getPanelHeader("Appearance & Theming", "appearance")} key="2">
                        <Form.Item label="Primary Accent Color" name={['appearance', 'primary_color']}>
                            <ColorPicker showText />
                        </Form.Item>
                        <Form.Item label="Secondary Accent Color" name={['appearance', 'secondary_color']}>
                            <ColorPicker showText />
                        </Form.Item>
                        <Form.Item label="Default Theme" name={['appearance', 'default_theme']}>
                           <Select>
                               <Option value="dark">Dark Theme</Option>
                               <Option value="light">Light Theme</Option>
                           </Select>
                        </Form.Item>
                    </Panel>

                    {/* সেকশন ৩: Exchange Settings */}
                    <Panel header={getPanelHeader("Exchange Settings", "exchange")} key="3">
                        <Form.Item label="Global Transaction Fee (%)" name={['exchange', 'global_fee_percent']}>
                            <Input type="number" addonAfter="%" />
                        </Form.Item>
                        <Form.Item label="Auto-Approval Threshold (USD)" name={['exchange', 'auto_approval_threshold']}>
                            <Input type="number" addonBefore="$" />
                        </Form.Item>
                        <Form.Item label="New Transaction Email Alerts" name={['exchange', 'email_alerts']} valuePropName="checked">
                            <Switch />
                        </Form.Item>
                    </Panel>

                    {/* সেকশন ৪: Security & Access */}
                    <Panel header={getPanelHeader("Security & Access", "security")} key="4">
                        <Form.Item label="Allow New User Registration" name={['security', 'allow_registration']} valuePropName="checked">
                            <Switch />
                        </Form.Item>
                        <Form.Item label="Require Email Verification" name={['security', 'require_email_verification']} valuePropName="checked">
                            <Switch />
                        </Form.Item>
                        <Form.Item label="Default User Role" name={['security', 'default_role']}>
                           <Select>
                               {/* Role গুলো API থেকে লোড করা উচিত */}
                               <Option value="user">User</Option>
                               <Option value="guest">Guest</Option>
                           </Select>
                        </Form.Item>
                    </Panel>

                    {/* সেকশন ৫: Integrations & API */}
                    <Panel header={getPanelHeader("Integrations & API", "integrations")} key="5">
                         <Form.Item label="Google Analytics ID" name={['integrations', 'google_analytics_id']}>
                            <Input placeholder="UA-XXXXX-Y" />
                        </Form.Item>
                        <Form.Item label="Facebook Page URL" name={['integrations', 'social_facebook']}>
                            <Input placeholder="https://facebook.com/yourpage" />
                        </Form.Item>
                         <Form.Item label="Twitter (X) Profile URL" name={['integrations', 'social_twitter']}>
                            <Input placeholder="https://twitter.com/yourprofile" />
                        </Form.Item>
                    </Panel>

                </Collapse>
            </Form>
        </div>
    );
};

export default SettingsPage;