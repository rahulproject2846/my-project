"use client";

import React, { useState, useEffect, useRef, Fragment, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Command } from 'cmdk';
import { useAuth } from '@/context/AuthContext'; // Corrected import path for AuthContext
import { useSettings } from '@/context/SettingsContext';
import { useTheme } from '@/context/ThemeContext';
import { Spin, Avatar, Dropdown, Tooltip } from 'antd';
import { 
    UserOutlined, LogoutOutlined, ProfileOutlined, LoginOutlined, SunOutlined, MoonOutlined, 
    SettingOutlined, SearchOutlined, AppstoreOutlined // AppstoreOutlined added for Admin Panel icon
} from '@ant-design/icons';
import './Header.css';

// ছোট Helper কম্পোনেন্ট: Magnetic Button
const MagneticButton = ({ children }) => {
    const ref = useRef(null);
    const [position, setPosition] = useState({ x: 0, y: 0 });

    const handleMouse = (e) => {
        const { clientX, clientY } = e;
        const { height, width, left, top } = ref.current.getBoundingClientRect();
        const middleX = clientX - (left + width / 2);
        const middleY = clientY - (top + height / 2);
        setPosition({ x: middleX * 0.1, y: middleY * 0.1 });
    };

    const reset = () => { setPosition({ x: 0, y: 0 }); };

    return (
        <motion.div
            ref={ref}
            className="magnetic-button-wrapper"
            animate={{ x: position.x, y: position.y }}
            transition={{ type: 'spring', stiffness: 350, damping: 5, mass: 0.5 }}
            onMouseMove={handleMouse}
            onMouseLeave={reset}
        >
            {children}
        </motion.div>
    );
};

const Header = () => {
    const { isLoggedIn, user, logout, openAuthModal } = useAuth();
    const { settings, loadingSettings } = useSettings();
    const { theme, toggleTheme } = useTheme();
    const pathname = usePathname();
    const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isScrolled, setIsScrolled] = useState(false);
    const [openCmdk, setOpenCmdk] = useState(false);
    
    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        document.body.setAttribute('data-theme', theme);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [theme]);

    useEffect(() => {
        const down = (e) => {
            if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                setOpenCmdk((open) => !open);
            }
        };
        document.addEventListener('keydown', down);
        return () => document.removeEventListener('keydown', down);
    }, []);
    
    const siteName = settings?.general?.site_name || 'CrossXact';
    const siteLogo = settings?.general?.logo_url;
    const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5000';

    // --- পরিবর্তন শুরু: ডাইনামিক মেন্যু আইটেম ---
    const profileMenuItems = useMemo(() => {
        const items = [
            { 
                key: 'profile', 
                icon: <ProfileOutlined />, 
                label: <Link href="/profile">My Profile</Link> 
            },
        ];

        // ব্যবহারকারীর যদি 'admin' বা 'super-admin' রোল থাকে, তাহলে অ্যাডমিন লিঙ্কগুলো দেখানো হবে
        // user.roles একটি অ্যারে অফ স্ট্রিং (রোল নাম) বলে ধরে নেওয়া হচ্ছে।
        const userRoles = user?.roles?.map(role => role.name) || []; // Assuming roles are objects with a 'name' property
        const isAdmin = userRoles.includes('admin') || userRoles.includes('super-admin');

        if (isAdmin) {
            items.push(
                { 
                    key: 'admin-panel', 
                    icon: <AppstoreOutlined />, 
                    label: <Link href="/admin/dashboard">Admin Panel</Link> 
                },
                { 
                    key: 'website-settings', // Changed key to avoid conflict with user settings
                    icon: <SettingOutlined />, 
                    label: <Link href="/admin/settings">Website Settings</Link> 
                }
            );
        }
        
        items.push(
            { type: 'divider' },
            { 
                key: 'logout', 
                icon: <LogoutOutlined />, 
                label: 'Logout', 
                onClick: logout, 
                danger: true 
            }
        );

        return items;

    }, [user, logout]); // user এবং logout এখন dependency
    // --- পরিবর্তন শেষ ---

    const navLinks = (onLinkClick = () => {}) => (
        <ul>
            <li><Link href="/" className={pathname === '/' ? 'active' : ''} onClick={onLinkClick}>Home</Link></li>
            <li><Link href="/about" className={pathname === '/about' ? 'active' : ''} onClick={onLinkClick}>About Us</Link></li>
            <li><Link href="/blog" className={pathname.startsWith('/blog') ? 'active' : ''} onClick={onLinkClick}>Our Blog</Link></li>
            <li><Link href="/contact" className={pathname === '/contact' ? 'active' : ''} onClick={onLinkClick}>Contact</Link></li>
        </ul>
    );

    return (
        <Fragment>
            <header className={`main-header ${isScrolled ? 'scrolled' : ''}`}>
                <div className="header-content">
                    <Link href="/" className="logo">
                        {siteLogo ? (
                            <img src={`${BACKEND_URL}${siteLogo}`} alt={siteName} className="logo-image" />
                        ) : (
                            <span className="logo-image-placeholder">X</span>
                        )}
                        {!loadingSettings && <span className="logo-text">{siteName}</span>}
                        {loadingSettings && <Spin size="small" />}
                    </Link>
                    
                    <nav className="main-nav">{navLinks()}</nav>

                    <div className="header-controls">
                        <MagneticButton>
                            <Tooltip title="Search (Ctrl+K)">
                                <button className="control-btn-v2" onClick={() => setOpenCmdk(true)}><SearchOutlined /></button>
                            </Tooltip>
                        </MagneticButton>
                        <MagneticButton>
                            <Tooltip title="Toggle Theme">
                                <button className="control-btn-v2 theme-toggle" onClick={toggleTheme}>
                                    <div className="theme-icon-wrapper">
                                        <span className="theme-icon"><SunOutlined /></span>
                                        <span className="theme-icon"><MoonOutlined /></span>
                                    </div>
                                </button>
                            </Tooltip>
                        </MagneticButton>

                        {isLoggedIn ? (
                            <MagneticButton>
                                <Dropdown menu={{ items: profileMenuItems }} trigger={['click']} placement="bottomRight" transitionName="ant-slide-up">
                                    {/* user.profile?.avatar_url ব্যবহার করা হলো */}
                                    <Avatar className="profile-avatar" src={user?.profile?.avatar_url ? `${BACKEND_URL}${user.profile.avatar_url}` : null} icon={<UserOutlined />} />
                                </Dropdown>
                            </MagneticButton>
                        ) : (
                            <MagneticButton>
                                <Tooltip title="Login / Signup">
                                    <button onClick={openAuthModal} className="control-btn-v2 login-btn">
                                        <LoginOutlined />
                                    </button>
                                </Tooltip>
                            </MagneticButton>
                        )}
                    </div>
                </div>
            </header>
            
            <AnimatePresence>
                {openCmdk && (
                    <Command.Dialog open={openCmdk} onOpenChange={setOpenCmdk} aria-labelledby="cmdk-dialog-title">
                        <div style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', borderWidth: 0 }}>
                            <h2 id="cmdk-dialog-title">Command Palette</h2>
                        </div>
                        <Command.Input placeholder="Type a command or search..." />
                        <Command.List>
                            <Command.Empty>No results found.</Command.Empty>
                            <Command.Group heading="Navigation">
                                <Command.Item onSelect={() => { window.location.href = '/'; setOpenCmdk(false); }}>Home</Command.Item>
                                <Command.Item onSelect={() => { window.location.href = '/profile'; setOpenCmdk(false); }}>My Profile</Command.Item>
                            </Command.Group>
                            <Command.Group heading="Actions">
                                <Command.Item onSelect={() => { toggleTheme(); setOpenCmdk(false); }}>Toggle Theme</Command.Item>
                                {isLoggedIn && <Command.Item onSelect={() => { logout(); setOpenCmdk(false); }}>Logout</Command.Item>}
                            </Command.Group>
                        </Command.List>
                    </Command.Dialog>
                )}
            </AnimatePresence>
        </Fragment>
    );
};

export default Header;
