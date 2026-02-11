// src/config/antdTheme.js

// আমাদের globals.css-এ থাকা CSS ভেরিয়েবলগুলো এখানে ব্যবহার করা হচ্ছে
// light theme variables
const lightThemeVars = {
  primaryColor: '#007bff',
  textColor: '#212529',
  textColorSecondary: '#6c757d',
  backgroundColor: '#f8f9fa',
  cardBackgroundColor: '#ffffff',
  borderColor: '#dee2e6',
};

// dark theme variables
const darkThemeVars = {
  primaryColor: '#38bdf8',
  textColor: '#e5e7eb',
  textColorSecondary: '#9ca3af',
  backgroundColor: '#0d1117',
  cardBackgroundColor: '#161b22',
  borderColor: '#30363d',
};


// এটি হলো মূল থিম অবজেক্ট, যা আমরা ConfigProvider-কে পাঠাব
export const getAntdTheme = (themeMode) => {
    const vars = themeMode === 'dark' ? darkThemeVars : lightThemeVars;
    
    return {
        // Token হলো AntD-এর ডিজাইনের মূল ভিত্তি
        token: {
            colorPrimary: vars.primaryColor,
            colorText: vars.textColor,
            colorTextSecondary: vars.textColorSecondary,
            colorBgBase: vars.backgroundColor,
            borderRadius: 8,
            fontFamily: "var(--font-body), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
        },
        // নির্দিষ্ট কম্পোনেন্টের জন্য স্টাইল ওভাররাইড
        components: {
            Typography: {
                colorText: vars.textColor, // <-- **এই লাইনটিই আপনার সমস্যার মূল সমাধান**
                colorTextSecondary: vars.textColorSecondary,
                // আপনি চাইলে এখানে h1, h2 ইত্যাদির জন্য আলাদা ফন্ট সাইজও সেট করতে পারেন
            },
            Table: {
                colorBgContainer: 'transparent',
                borderColor: vars.borderColor,
                headerColor: vars.textColor,
                headerBg: 'transparent',
                // ... এবং অন্যান্য
            },
            // ... আপনি এখানে Modal, Button, Tag ইত্যাদির জন্যও স্টাইল সেট করতে পারেন ...
        },
    };
};