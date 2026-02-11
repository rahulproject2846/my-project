// src/components/common/Preloader.js

'use client'; // এই কম্পোনেন্টটি ক্লায়েন্টে চলবে

import React, { useState, useEffect } from 'react';
import './Preloader.css'; // আমাদের নতুন CSS ফাইল ইম্পোর্ট করছি

const Preloader = () => {
  // 'loading' অবস্থাটি ট্র্যাক করার জন্য একটি স্টেট
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // যখন কম্পোনেন্টটি প্রথমবার লোড হবে, এই কোডটি চলবে
    const timer = setTimeout(() => {
      setLoading(false); // ১.৮ সেকেন্ড পর লোডিং অবস্থাকে false করে দেওয়া হবে
    }, 1800); // আপনি এই সময় পরিবর্তন করতে পারেন

    // কম্পোনেন্টটি আনমাউন্ট হলে টাইমার পরিষ্কার করা হবে
    return () => clearTimeout(timer);
  }, []); // [] মানে এই ইফেক্টটি শুধু একবারই চলবে

  return (
    // লোডিং অবস্থা অনুযায়ী ডাইনামিকভাবে 'loaded' ক্লাস যোগ করা হবে
    <div className={`preloader ${!loading ? 'loaded' : ''}`}>
      <div className="preloader-content">
        {/* ভবিষ্যতে এখানে আপনার SVG লোগো বসাতে পারবেন */}
        <div className="preloader-logo">
          X
        </div>
      </div>
    </div>
  );
};

export default Preloader;