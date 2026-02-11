// src/App.js (চূড়ান্ত, অপটিমাইজড এবং সম্পূর্ণ সংস্করণ)

import React, { useEffect } from 'react'; // <<--- useEffect ইম্পোর্ট করা হয়েছে
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ConfigProvider, theme as antdTheme, Spin, App as AntdApp, message } from 'antd';
import 'antd/dist/reset.css';

// আমাদের বানানো কনটেক্সট এবং হুক ইম্পোর্ট
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { useAuth } from './hooks/useAuth'; // <<--- আমাদের বানানো useAuth হুক

// কম্পোনেন্ট এবং পেজ ইম্পোর্ট
import Login from './pages/Login';
import AdminLayout from './layouts/AdminLayout';
import PrivateRoute from './components/PrivateRoute';
import Dashboard from './pages/Dashboard';
import Settings from './pages/Settings';
import UserManagement from './pages/UserManagement';
import AuditLogPage from './pages/AuditLogPage';
import TransactionManagement from './pages/TransactionManagement';
import ExchangeEngine from './pages/ExchangeEngine';
import TestimonialManagement from './pages/TestimonialManagement';
import NotificationManagement from './pages/NotificationManagement';
import NewsManagement from './pages/NewsManagement';
import RoleManagement from './pages/RoleManagement';

// AppRoutes কম্পোনেন্টটি এখন AuthProvider-এর ভেতরে থাকবে
const AppRoutes = () => {
    const { theme, loadingTheme } = useTheme();
    const navigate = useNavigate();
    const { logout } = useAuth(); // <<--- useAuth থেকে logout ফাংশনটি নিন

    // <<--- নতুন এবং সবচেয়ে গুরুত্বপূর্ণ পরিবর্তন ---<<
    // এই useEffectটি apiClient থেকে পাঠানো 'auth-error' সংকেত শোনার জন্য অপেক্ষা করবে
    useEffect(() => {
        const handleAuthError = () => {
            message.error('Your session has expired or is invalid. Please log in again.');
            logout(); // localStorage এবং state পরিষ্কার করবে
            navigate('/login'); // লগ-ইন পেজে পাঠাবে
        };

        // 'auth-error' ইভেন্টের জন্য একজন লিসেনার যোগ করুন
        window.addEventListener('auth-error', handleAuthError);

        // কম্পোনেন্ট আনমাউন্ট হওয়ার সময় লিসেনারটি সরিয়ে ফেলুন (মেমোরি লিক রোধ করার জন্য)
        return () => {
            window.removeEventListener('auth-error', handleAuthError);
        };
    }, [logout, navigate]); // logout এবং navigate ফাংশনকে dependency হিসেবে যোগ করুন
    // <<--- পরিবর্তন শেষ ---<<


    const antdConfig = {
        token: {
            colorPrimary: theme.primaryColor,
            colorText: theme.themeMode === 'dark' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(0, 0, 0, 0.88)',
            colorTextSecondary: theme.themeMode === 'dark' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.65)',
            colorTextHeading: theme.themeMode === 'dark' ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.95)',
            borderRadius: theme.borderRadius,
            fontFamily: theme.fontFamily,
            colorBgContainer: theme.themeMode === 'dark' ? '#1d1d1d' : '#ffffff',
        },
        algorithm: theme.themeMode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        components: {
            Layout: {
                siderBg: theme.themeMode === 'dark' ? theme.secondaryColor : '#001529',
                bodyBg: theme.themeMode === 'dark' ? '#141414' : '#f5f7fa',
                headerBg: theme.themeMode === 'dark' ? '#1d1d1d' : '#ffffff',
            },
            Menu: {
                darkItemBg: theme.secondaryColor,
                darkSubMenuItemBg: theme.secondaryColor,
                darkItemSelectedBg: theme.primaryColor,
                darkItemColor: 'rgba(255, 255, 255, 0.65)',
                darkItemHoverColor: '#ffffff',
                darkPopupBg: theme.secondaryColor,
            },
            Card: {
                colorBgContainer: theme.themeMode === 'dark' ? '#1d1d1d' : '#ffffff',
            },
            Tabs: {
                itemColor: theme.themeMode === 'dark' ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.65)',
                itemSelectedColor: theme.primaryColor,
                inkBarColor: theme.primaryColor,
            },
        }
    };

    if (loadingTheme) {
        return <Spin size="large" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }} />;
    }

    return (
        <ConfigProvider theme={antdConfig}>
            <AntdApp>
                <Toaster
                    position="top-right"
                    reverseOrder={false}
                    toastOptions={{
                        style: { background: '#363636', color: '#fff' },
                    }}
                />
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/" element={<PrivateRoute><AdminLayout /></PrivateRoute>}>
                        <Route index element={<Navigate to="/dashboard" replace />} />
                        <Route path="dashboard" element={<Dashboard />} />
                        <Route path="users" element={<UserManagement />} />
                        <Route path="roles" element={<RoleManagement />} />
                        <Route path="exchange-engine" element={<ExchangeEngine />} />
                        <Route path="transactions" element={<TransactionManagement />} />
                        <Route path="testimonials" element={<TestimonialManagement />} />
                        <Route path="news" element={<NewsManagement />} />
                        <Route path="notifications" element={<NotificationManagement />} />
                        <Route path="audit-logs" element={<AuditLogPage />} />
                        <Route path="settings" element={<Settings />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
            </AntdApp>
        </ConfigProvider>
    );
}

// AuthProvider নামে একটি নতুন কম্পোনেন্ট তৈরি করা হলো
const AuthProvider = ({ children }) => {
    // এই Provider-টি useAuth হুকটিকে stateful বানাবে এবং পুরো অ্যাপে ছড়িয়ে দেবে
    // আপাতত আমাদের useAuth হুকটি নিজেই state ম্যানেজ করছে, তাই একটি খালি Provider যথেষ্ট
    // ভবিষ্যতে প্রয়োজন হলে এখানে Context যোগ করা যাবে
    return <>{children}</>;
};


// মূল App কম্পোনেন্ট এখন রাউটার এবং প্রোভাইডারগুলোকে র‍্যাপ করবে
function App() {
    return (
        <Router>
            <ThemeProvider>
                <AuthProvider>
                    <AppRoutes />
                </AuthProvider>
            </ThemeProvider>
        </Router>
    );
}

export default App;