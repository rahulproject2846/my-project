// src/components/settings/AppearanceSettings.js (v1.0 - The "Visual Identity Suite")

import React, { useState, useEffect } from 'react';
import {
    Form, Input, Switch, Typography, Row, Col, Divider,
    Button, message, Tooltip, Space, Card, ColorPicker,
    Slider, Select, Popover, Alert, InputNumber
} from 'antd';
import { 
    BgColorsOutlined, FormatPainterOutlined, FontSizeOutlined, 
    CompressOutlined, ExpandOutlined, SaveOutlined, EyeOutlined 
} from '@ant-design/icons';
import { useTheme } from '../../context/ThemeContext'; // ThemeContext-এর পাথ ঠিক রাখুন
import tinycolor from 'tinycolor2'; // <-- `npm install tinycolor2`

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

// --- Helper Components ---

// --- নতুন: Live Preview Canvas ---
const LivePreviewCanvas = () => {
    const form = Form.useFormInstance();
    const { theme } = useTheme(); // লাইভ থিম পরিবর্তন দেখার জন্য

    // Form থেকে লাইভ মান নেওয়া হচ্ছে
    const primaryColor = Form.useWatch('primary_color', form);
    const borderRadius = Form.useWatch('border_radius', form);

    // ColorPicker অবজেক্ট থেকে hex স্ট্রিং বের করা
    const finalColor = typeof primaryColor === 'object' ? primaryColor.toHexString() : primaryColor;
    
    return (
        <Card title="Live Website Preview">
            <div style={{ 
                height: '400px', 
                borderRadius: '8px', 
                background: theme === 'dark' ? '#0d1117' : '#f8f9fa', 
                padding: '24px',
                transition: 'background 0.3s ease'
            }}>
                <div style={{
                    background: finalColor || '#38bdf8',
                    color: tinycolor(finalColor).isLight() ? '#000' : '#FFF',
                    padding: '8px 16px',
                    borderRadius: `${borderRadius || 12}px`,
                    marginBottom: '16px'
                }}>
                    <Title level={5} style={{ color: 'inherit', margin: 0 }}>This is a Button</Title>
                </div>
                 <Paragraph style={{ color: theme === 'dark' ? '#e5e7eb' : '#212529' }}>
                     The appearance of components like buttons, cards, and text will update in real-time.
                 </Paragraph>
            </div>
        </Card>
    );
};


// --- মূল কম্পোনেন্ট ---
const AppearanceSettings = () => {
    const form = Form.useFormInstance();
    const { updateGlobalTheme, saveThemeAsDraft, publishTheme } = useTheme();

    const [colorPalette, setColorPalette] = useState([]);

    const handleValuesChange = (changedValues) => {
        // লাইভ থিম আপডেট করা
        if(Object.keys(changedValues).length > 0){
             updateGlobalTheme(form.getFieldsValue(true));
        }
        
        // --- নতুন: Brand Color Palette Generator ---
        if(changedValues.primary_color) {
            const color = tinycolor(typeof changedValues.primary_color === 'object' ? changedValues.primary_color.toHexString() : changedValues.primary_color);
            const palette = [
                color.toHexString(),
                color.clone().lighten(15).toHexString(),
                color.clone().darken(15).toHexString(),
                color.clone().saturate(20).toHexString(),
                color.clone().desaturate(20).toHexString(),
            ];
            setColorPalette(palette);
        }
    };
    
    // --- নতুন: Layout & Density Controls ---
    const handleDensityChange = (density) => {
        const spacings = {
            compact: { sm: 6, md: 12, lg: 18, xl: 24 },
            comfortable: { sm: 8, md: 16, lg: 24, xl: 32 },
            spacious: { sm: 10, md: 20, lg: 30, xl: 40 }
        };
        message.info(`DEMO: This would update global CSS variables for spacing.`);
        // 실제 구현: document.documentElement.style.setProperty('--spacing-md', `${spacings[density].md}px`);
    };

    return (
        <Row gutter={24}>
            {/* বাম কলাম: সেটিংস */}
            <Col xs={24} md={14}>
                <Form onValuesChange={handleValuesChange}>
                    <Card title={<Space><BgColorsOutlined/>Theme & Colors</Space>} bordered={false}>
                        <Form.Item label="Theme Mode" name="theme_mode" valuePropName="checked">
                             <Switch checkedChildren="Dark" unCheckedChildren="Light" />
                        </Form.Item>

                        <Form.Item label="Primary Color (Brand Color)" name="primary_color">
                            <ColorPicker showText />
                        </Form.Item>
                        
                        {/* --- নতুন: Brand Color Palette --- */}
                        <Title level={5}>Generated Color Palette</Title>
                        <Space wrap>
                             {colorPalette.map((color, i) => <div key={i} style={{ width: 30, height: 30, background: color, borderRadius: '50%', border: '2px solid #fff' }} />)}
                        </Space>
                        <Alert message="DEMO: This palette can be used across the application for consistency." type="info" showIcon style={{marginTop: 16}} />
                    </Card>

                     <Card title={<Space><FormatPainterOutlined/>Layout & Typography</Space>} bordered={false} style={{marginTop: 24}}>
                         {/* --- নতুন: Layout & Density --- */}
                        <Form.Item label="Container Width (px)" name="container_width">
                             <Slider min={1000} max={1600} step={100} />
                        </Form.Item>
                        <Form.Item label="Density">
                             <Button.Group>
                                 <Button onClick={() => handleDensityChange('compact')}>Compact</Button>
                                 <Button onClick={() => handleDensityChange('comfortable')}>Comfortable</Button>
                                 <Button onClick={() => handleDensityChange('spacious')}>Spacious</Button>
                             </Button.Group>
                        </Form.Item>

                        <Divider/>
                        
                         {/* --- নতুন: Advanced Typography --- */}
                        <Form.Item label="Font Family" name="font_family" tooltip="Requires backend to link Google Fonts dynamically.">
                             <Select showSearch placeholder="e.g., Poppins">
                                 <Option value="'Poppins', sans-serif">Poppins</Option>
                                 <Option value="'Inter', sans-serif">Inter</Option>
                                 <Option value="'Roboto', sans-serif">Roboto</Option>
                                 <Option value="'Lato', sans-serif">Lato</Option>
                             </Select>
                        </Form.Item>
                        <Form.Item label="Base Font Size (px)" name="font_size_base">
                            <InputNumber min={12} max={18} style={{width: '100%'}}/>
                        </Form.Item>
                     </Card>

                    <Card title="Custom Code" bordered={false} style={{marginTop: 24}}>
                        <Form.Item label="Custom CSS" name="custom_css"><TextArea rows={4} /></Form.Item>
                    </Card>
                </Form>
            </Col>
            
            {/* ডান কলাম: লাইভ প্রিভিউ এবং অ্যাকশন */}
            <Col xs={24} md={10}>
                {/* --- নতুন: Live Preview Canvas --- */}
                <LivePreviewCanvas />
                
                {/* --- নতুন: Save & Publish Workflow --- */}
                <Card style={{marginTop: 24}}>
                    <Space direction="vertical" style={{width: '100%'}}>
                         <Paragraph type="secondary">Your changes are being previewed in real-time. Save them as a draft, or publish them to make them live for all users.</Paragraph>
                         <Space>
                             <Button icon={<SaveOutlined/>} onClick={saveThemeAsDraft}>Save as Draft</Button>
                             <Button type="primary" icon={<EyeOutlined/>} onClick={publishTheme}>Publish Live</Button>
                         </Space>
                         <Alert message="DEMO: 'Save as Draft' would use localStorage, 'Publish' would make an API call." type="info" showIcon/>
                    </Space>
                </Card>
            </Col>
        </Row>
    );
};

export default AppearanceSettings;