// src/app/profile/page.js
import React from 'react';
import OverviewPageClient from '@/components/profile/OverviewPageClient';
import './page.css';

export const metadata = {
  title: 'Profile Overview - CrossXact',
};

const OverviewPage = () => {
    return <OverviewPageClient />;
};

export default OverviewPage;