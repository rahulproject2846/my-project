// src/app/layout.js (চূড়ান্ত এবং আর্কিটেকচারালি সঠিক সংস্করণ)

import '@ant-design/v5-patch-for-react-19';
import { Poppins, Inter, Roboto_Mono, Outfit } from 'next/font/google';
import './globals.css';
import Providers from '@/app/Providers'; // <-- Providers এখানে ইম্পোর্ট করা হচ্ছে
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import Preloader from '@/components/common/Preloader';
import BackToTop from '@/components/common/BackToTop';
import LiveChat from '@/components/common/LiveChat';

// --- ফন্ট কনফিগারেশন (অপরিবর্তিত) ---const fontHeading = Poppins({
// ফন্ট কনফিগারেশন: ফন্টগুলো লোড করে CSS ভ্যারিয়েবলে পরিণত করা হচ্ছে
const fontHeading = Poppins ({
  subsets: ['latin'],
  display: 'swap', // ফন্ট লোড হওয়ার সময় টেক্সট দৃশ্যমান থাকবে
  weight: ['400', '500', '600', '700'],
  variable: '--font-heading', // এই ভ্যারিয়েবলটি CSS-এ ব্যবহৃত হবে
});

const fontBody = Outfit({
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500', '600'],
  variable: '--font-body',
});

const fontMono = Outfit({
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500'],
  variable: '--font-mono',
});


// RootLayout একটি সার্ভার কম্পোনেন্ট থাকবে
export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body className={`${fontHeading.variable} ${fontBody.variable} ${fontMono.variable}`}>
        
        {/* --- **চূড়ান্ত সমাধান:** Providers এখন children-কে র‍্যাপ করছে --- */}
        {/* 
           এটি নিশ্চিত করে যে, যেকোনো পৃষ্ঠা (children), তা সার্ভার বা ক্লায়েন্ট যাই হোক না কেন,
           তার ক্লায়েন্ট-সাইড অংশটি Providers-এর Context Tree-এর ভেতরেই থাকবে।
        */}
        <Providers>
          <Preloader />
          <Header />
          <main>
            {children} {/* <-- আপনার page.js এখানে রেন্ডার হবে */}
          </main>
          <BackToTop />
          <LiveChat />
          <Footer />
        </Providers>

      </body>
    </html>
  );
}