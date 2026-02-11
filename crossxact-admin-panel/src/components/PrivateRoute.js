// src/components/PrivateRoute.js (চূড়ান্ত সঠিক সংস্করণ)

import React from 'react';
import { Navigate } from 'react-router-dom';

const PrivateRoute = ({ children }) => {
  // Login.js ফাইলে যে নামে টোকেন সেভ করা হয়েছে, ঠিক সেই নামেই এখানে পড়তে হবে।
  const token = localStorage.getItem('token'); // <-- 'adminToken' এর বদলে 'token' ব্যবহার করুন।

  if (!token) {
    // যদি টোকেন খুঁজে না পাওয়া যায়, তাহলে লগইন পেজে ফেরত পাঠান।
    return <Navigate to="/login" />;
  }

  // যদি টোকেন পাওয়া যায়, তাহলে সুরক্ষিত পেজটি দেখান।
  return children;
};

export default PrivateRoute;