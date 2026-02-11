"use client";

import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Typography } from 'antd';
import { 
    PlusCircleOutlined, 
    CalculatorOutlined, 
    EditOutlined, 
    CheckCircleOutlined, 
    WalletOutlined 
} from '@ant-design/icons';
import { motion, useInView } from "framer-motion";
import './HowItWorksSection.css';

const { Title, Paragraph } = Typography;

// --- StepCard কম্পোনেন্ট (Crystal Glass UI) ---
const StepCard = ({ icon: StepIcon, title, description, stepNumber, info }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const cardRef = useRef(null);

    // 3D Tilt ইফেক্টের জন্য Mouse Events
    const handleMouseMove = (e) => {
        const { clientX, clientY, currentTarget } = e;
        const { left, top, width, height } = currentTarget.getBoundingClientRect();
        const x = (clientX - left - width / 2) / 20;
        const y = (clientY - top - height / 2) / 20;
        if (cardRef.current) {
            cardRef.current.style.transform = `perspective(1000px) rotateY(${x}deg) rotateX(${-y}deg)`;
        }
    };

    const handleMouseLeave = () => {
        if (cardRef.current) {
            cardRef.current.style.transform = `perspective(1000px) rotateY(0deg) rotateX(0deg)`;
        }
    };

    return (
        <div 
            className="step-card-wrapper"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            <div
                ref={cardRef}
                className={`step-card-crystal ${isExpanded ? 'expanded' : ''}`}
                data-step-number={`0${stepNumber + 1}`}
            >
                <div className="card-glare"></div>
                <div className="card-content">
                    <div className="icon-wrapper" style={{ marginBottom: '20px' }}>
                        {/* Ant Design Icon ব্যবহার করা হয়েছে */}
                        <StepIcon style={{ fontSize: '50px', color: 'var(--accent-primary)' }} />
                    </div>
                    
                    <Title level={4} className="step-title">{title}</Title>
                    <Paragraph className="step-description">{description}</Paragraph>
                    
                    <div className="more-info-toggle" onClick={() => setIsExpanded(!isExpanded)}>
                        <span>{isExpanded ? 'Show Less' : 'More Info'}</span>
                        <PlusCircleOutlined className="more-info-icon" />
                    </div>
                    
                    <div className="more-info-content">
                        <Paragraph>{info}</Paragraph>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- মূল সেকশন কম্পোনেন্ট ---
const HowItWorksSection = () => {
    const { t } = useTranslation();
    const sectionRef = useRef(null);
    const isInView = useInView(sectionRef, { once: true, amount: 0.2 });

    const containerVariants = {
        hidden: {},
        visible: {
            transition: { staggerChildren: 0.15, delayChildren: 0.3 }
        }
    };

    const itemVariants = {
        hidden: { y: 40, opacity: 0, scale: 0.95 },
        visible: { 
            y: 0, 
            opacity: 1, 
            scale: 1,
            transition: { type: "spring", stiffness: 100, damping: 15 } 
        }
    };

    const pathVariants = {
        hidden: { pathLength: 0 },
        visible: {
            pathLength: 1,
            transition: { duration: 2, ease: "easeInOut" }
        }
    };

    // steps array তে lottieUrl এর বদলে Ant Design Icons বসানো হয়েছে
    const steps = [
        { 
            icon: CalculatorOutlined, 
            title: t('step1Title', 'Select Compute'), 
            description: t('step1Desc', 'Select your preferred currencies and enter the exact amount you want to exchange right now.'), 
            info: t('step1Info', 'Get accurate rates with our real-time calculator.') 
        },
        { 
            icon: EditOutlined, 
            title: t('step2Title', 'Provide Details'), 
            description: t('step2Desc', 'Provide your valid account details and all necessary transaction information for a secure processing.'), 
            info: t('step2Info', 'Send encrypted data securely & transmitted to our servers') 
        },
        { 
            icon: CheckCircleOutlined, 
            title: t('step3Title', 'Confirm & Pay'), 
            description: t('step3Desc', 'Carefully review all your order details and complete the final payment process securely.'), 
            info: t('step3Info', 'Double-check all details before confirm and get tracking ID') 
        },
        { 
            icon: WalletOutlined, 
            title: t('step4Title', 'Receive Funds'), 
            description: t('step4Desc', 'Get your successfully exchanged currency directly into your verified personal bank account.'), 
            info: t('step4Info', 'Most transactions are completed within minutes.') 
        },
    ];
    
    return (
        <div className="section-container">
            <header className="section-header">
                <h2 className="section-title">
                    The Journey in <span className="highlight">4 Simple Steps</span>
                </h2>
                <p className="section-description">
                    Follow our clear, secure, and streamlined process to complete your exchange. Each step is designed for your peace of mind and efficiency.
                </p>
            </header>

            <motion.div 
                ref={sectionRef}
                className="steps-container"
                variants={containerVariants}
                initial="hidden"
                animate={isInView ? "visible" : "hidden"}
            >
                <svg className="illuminated-path-svg" viewBox="0 0 1100 70" preserveAspectRatio="none">
                    <defs>
                        <linearGradient id="path-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="var(--accent-secondary)" stopOpacity="0.5" />
                            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="1" />
                        </linearGradient>
                    </defs>
                    <motion.path
                        d="M 150,35 C 300,35 300,35 450,35 S 600,35 750,35 S 900,35 950,35"
                        fill="none"
                        stroke="url(#path-gradient)"
                        strokeWidth="3"
                        strokeLinecap="round"
                        variants={pathVariants}
                    />
                </svg>
            
                <div className="steps-grid-crystal">
                    {steps.map((step, index) => (
                        <motion.div key={index} variants={itemVariants}>
                            <StepCard 
                                icon={step.icon}
                                title={step.title}
                                description={step.description}
                                stepNumber={index}
                                info={step.info}
                            />
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
};

export default HowItWorksSection;