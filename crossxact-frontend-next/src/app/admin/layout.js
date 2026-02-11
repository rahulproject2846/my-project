import React from 'react';
import AdminLayout from '@/components/admin/AdminLayout';

export const metadata = {
  title: 'CrossXact Admin Panel',
  description: 'Admin panel for CrossXact',
};

const AdminRootLayout = ({ children }) => {
    return (
        // এখানে html বা body ট্যাগের প্রয়োজন নেই, কারণ এটি রুট লেআউটের ভেতরে থাকবে
        <AdminLayout>
            {children}
        </AdminLayout>
    );
};

export default AdminRootLayout;