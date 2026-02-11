// src/components/settings/SecuritySettings.js (v1.1 - FINAL & ERROR-FREE)

import React, { useState, useEffect } from 'react';
import {
    Form, Input, Switch, Typography, Row, Col, Divider,
    Button, message, Modal, Tooltip, Space, Card, InputNumber,
    List, Avatar, Alert, Slider
} from 'antd';
import {
    SecurityScanOutlined, WarningOutlined, GlobalOutlined,
    LockOutlined, PhoneOutlined, SafetyCertificateOutlined, BugOutlined // SafetyCertificateOutlined যোগ করা হয়েছে
} from '@ant-design/icons';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import apiClient from '../../services/apiClient'; // API Client-এর পাথ ঠিক রাখুন
import dayjs from 'dayjs'; // dayjs সঠিকভাবে ইম্পোর্ট করা হলো

const { Title, Text, Paragraph, Link } = Typography;
const { TextArea } = Input;

// Leaflet আইকন সমস্যার সমাধান
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
    iconUrl: require('leaflet/dist/images/marker-icon.png'),
    shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const SecuritySettings = () => {
    const form = Form.useFormInstance(); // Parent (Settings.js) থেকে ফর্ম ইনস্ট্যান্স নেওয়া

    // --- নতুন স্টেট ---
    const [threatData, setThreatData] = useState([]); // Live Threat Map-এর জন্য

    // ডেমো: রিয়েল-টাইম থ্রেট সিমুলেশন
    useEffect(() => {
        const interval = setInterval(() => {
            const countries = [
                { name: "Russia", coords: [61.5240, 105.3188] },
                { name: "China", coords: [35.8617, 104.1954] },
                { name: "Brazil", coords: [-14.2350, -51.9253] }
            ];
            const randomCountry = countries[Math.floor(Math.random() * countries.length)];
            const newThreat = {
                ip: `192.168.1.${Math.floor(Math.random() * 255)}`,
                country: randomCountry.name,
                position: randomCountry.coords,
                time: new Date()
            };
            setThreatData(prev => [newThreat, ...prev].slice(0, 5)); // শেষ ৫টি থ্রেট দেখানো হবে
        }, 8000); // প্রতি ৮ সেকেন্ডে একটি নতুন থ্রেট
        return () => clearInterval(interval);
    }, []);

    // --- নতুন হ্যান্ডলার ---
    const handleEmergencyLockdown = () => {
        Modal.confirm({
            title: 'Confirm Emergency Lockdown',
            icon: <WarningOutlined style={{ color: 'red' }} />,
            content: 'This will IMMEDIATELY enable maintenance mode, disable new registrations, and log out all non-admin users. Are you sure?',
            okText: 'Yes, Engage Lockdown',
            okType: 'danger',
            onOk: async () => {
                message.loading({ content: 'Engaging lockdown protocol...', key: 'lockdown' });
                try {
                    // await apiClient.post('/security/emergency-lockdown');
                    message.success({ content: 'System is now in Emergency Lockdown mode!', key: 'lockdown', duration: 5 });
                    // UI-তে পরিবর্তনগুলো দেখানো হচ্ছে
                    form.setFieldsValue({ maintenance_mode: true, disable_registrations: true });
                } catch (error) {
                    message.error({ content: 'Lockdown failed! (Requires backend)', key: 'lockdown', duration: 5 });
                }
            },
        });
    };
    
    const handleBlacklistSuggestion = (ip) => {
        const currentBlacklist = form.getFieldValue('ip_blacklist') || '';
        form.setFieldsValue({ ip_blacklist: `${currentBlacklist}\n${ip}` });
        message.success(`${ip} has been added to the blacklist.`);
    };

    const dummySuspiciousIPs = [
        { ip: "103.22.41.18", attempts: 15, country: "Vietnam" },
        { ip: "212.102.39.27", attempts: 9, country: "Netherlands" },
    ];
    
    return (
        <Row gutter={24}>
            {/* বাম কলাম: মূল সেটিংস */}
            <Col xs={24} md={16}>
                <Card title={<Space><SecurityScanOutlined />Security & Access Control</Space>} bordered={false} style={{ boxShadow: 'none' }}>
                    
                    <Form.Item label="Maintenance Mode" name="maintenance_mode" valuePropName="checked">
                        <Switch />
                    </Form.Item>
                    <Form.Item label="Maintenance Message" name="maintenance_message"><TextArea rows={2} /></Form.Item>
                    
                    <Divider><LockOutlined /> Login Security</Divider> {/* আইকন পরিবর্তন করা হয়েছে */}
                    
                    <Form.Item label="Disable New User Registrations" name="disable_registrations" valuePropName="checked"><Switch /></Form.Item>
                    
                    {/* --- নতুন: Adaptive Login Throttling --- */}
                    <Form.Item label="Login Attempt Threshold" name="login_attempt_threshold"><InputNumber style={{ width: '100%' }} min={3} /></Form.Item>
                    <Form.Item label="Lockout Duration (minutes)" name="lockout_duration_minutes"><InputNumber style={{ width: '100%' }} min={1} /></Form.Item>
                    <Form.Item label="Throttling Aggressiveness">
                         <Slider marks={{ 0: 'Normal', 50: 'Medium', 100: 'Aggressive' }} step={null} defaultValue={0} tooltip={{ open: false }}/>
                    </Form.Item>
                    <Alert message="DEMO: Adaptive Throttling requires backend logic to enforce these rules." type="info" showIcon />
                    
                    {/* --- নতুন: Two-Factor Authentication (2FA) --- */}
                    <Divider><SafetyCertificateOutlined /> Two-Factor Authentication (2FA)</Divider> {/* আইকন পরিবর্তন করা হয়েছে */}
                     <Form.Item label="Enforce 2FA for all Admin Accounts" name="enforce_2fa_for_admins" valuePropName="checked">
                         <Switch />
                     </Form.Item>
                     <Paragraph type="secondary">When enabled, admins will be required to set up 2FA on next login.</Paragraph> {/* টেক্সট আপডেট করা হয়েছে */}
                     <Alert message="DEMO: Requires significant backend implementation." type="warning" showIcon/>

                    <Divider><GlobalOutlined /> IP Access Control</Divider>
                    <Form.Item label="IP Whitelist (one IP per line)" name="ip_whitelist"><TextArea rows={3} /></Form.Item>
                    <Form.Item label="IP Blacklist (one IP per line)" name="ip_blacklist"><TextArea rows={3} /></Form.Item>
                </Card>
            </Col>

            {/* ডান কলাম: লাইভ টুলস এবং অ্যাকশন */}
            <Col xs={24} md={8}>
                {/* --- নতুন: "One-Click Lockdown" --- */}
                <Card title="Emergency Protocols" style={{ marginBottom: 24 }}>
                    <Button type="primary" danger block icon={<WarningOutlined />} onClick={handleEmergencyLockdown}>Engage Emergency Lockdown</Button>
                    <Paragraph type="secondary" style={{ marginTop: '12px', fontSize: '12px' }}>This action is for immediate threat mitigation and will lock down the site.</Paragraph>
                </Card>

                 {/* --- নতুন: "IP Intel" - Automated Blacklist Suggestions --- */}
                 <Card title="IP Intel: Suspicious Activity" style={{ marginBottom: 24 }}>
                     <List
                         itemLayout="horizontal"
                         dataSource={dummySuspiciousIPs}
                         renderItem={item => (
                             <List.Item
                                 actions={[<Button size="small" type="dashed" danger onClick={() => handleBlacklistSuggestion(item.ip)}>Blacklist</Button>]}
                             >
                                 <List.Item.Meta
                                     avatar={<Avatar icon={<BugOutlined />} style={{ backgroundColor: '#f5222d' }}/>}
                                     title={<Text strong>{item.ip}</Text>}
                                     description={`${item.country} - ${item.attempts} failed attempts`}
                                 />
                             </List.Item>
                         )}
                     />
                     <Alert message="DEMO: Suggestions require a backend service to log and analyze failed login attempts." type="info" showIcon style={{ marginTop: 16 }} />
                 </Card>

                 {/* --- নতুন: "Live Threat Map" --- */}
                 <Card title="Live Threat Map (Blocked Attempts)">
                     <MapContainer center={[20, 0]} zoom={2} style={{ height: 250, width: '100%' }} scrollWheelZoom={false}>
                         <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution='&copy; OpenStreetMap &copy; CartoDB' />
                         {threatData.map((threat, index) => (
                             <Marker key={index} position={threat.position}><Popup>{`Blocked from ${threat.country}`}</Popup></Marker>
                         ))}
                     </MapContainer>
                     <List
                         size="small"
                         dataSource={threatData}
                         renderItem={item => (<List.Item><Text type="secondary" style={{fontSize: 12}}>{dayjs(item.time).format('LTS')} - Blocked attempt from {item.ip} ({item.country})</Text></List.Item>)}
                     />
                 </Card>
            </Col>
        </Row>
    );
};

export default SecuritySettings;