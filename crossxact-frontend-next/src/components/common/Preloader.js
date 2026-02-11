'use client'; 

import React, { useState, useEffect } from 'react';
import './Preloader.css'; // আমাদের নতুন এবং আপগ্রেডেড CSS ফাইল

const Preloader = () => {
  const [loading, setLoading] = useState(true);
  const [phase, setPhase] = useState(0); // অ্যানিমেশনের ধাপ নিয়ন্ত্রণের জন্য

  useEffect(() => {
    // অ্যানিমেশনের ধাপগুলোর জন্য টাইমার সেট করা
    const phaseTimers = [
      setTimeout(() => setPhase(1), 200),   // Phase 1: Spark
      setTimeout(() => setPhase(2), 500),   // Phase 2: Forming Shards
      setTimeout(() => setPhase(3), 1200),  // Phase 3: Orbital Ring & Core Ignition
      setTimeout(() => {
          setPhase(4);                      // Phase 4: Shatter & Fade
          setLoading(false);                // মূল লোডিং অবস্থা বন্ধ করা
      }, 2500) // মোট সময়
    ];

    // কম্পোনেন্ট আনমাউন্ট হলে টাইমার পরিষ্কার করা
    return () => {
      phaseTimers.forEach(clearTimeout);
    };
  }, []);

  return (
    // লোডিং অবস্থা অনুযায়ী ডাইনামিকভাবে 'loaded' ক্লাস যোগ করা হবে
    <div className={`genesis-preloader ${!loading ? 'loaded' : ''}`}>
      <div className="preloader-container">
        
        {/* অ্যানিমেশনের প্রতিটি ধাপের জন্য আলাদা এলিমেন্ট */}
        <div className={`spark-phase ${phase >= 1 ? 'visible' : ''}`}>
            <div className="spark"></div>
        </div>

        <div className={`shards-phase ${phase >= 2 ? 'visible' : ''}`}>
            {/* CSS-এ ::before এবং ::after দিয়ে শার্ড তৈরি করা হবে */}
        </div>

        <div className={`ring-phase ${phase >= 3 ? 'visible' : ''}`}>
            <div className="orbital-ring"></div>
        </div>
        
        <div className={`core-phase ${phase >= 3 ? 'visible' : ''}`}>
            <div className="core-logo">X</div>
        </div>
        
        <div className={`shatter-phase ${phase === 4 ? 'visible' : ''}`}>
             {/* জাভাস্ক্রিপ্ট দিয়ে একাধিক শার্ড তৈরি করা যেতে পারে (ঐচ্ছিক) */}
             {/* অথবা CSS অ্যানিমেশন দিয়েও করা যায় */}
        </div>

      </div>
    </div>
  );
};

export default Preloader;