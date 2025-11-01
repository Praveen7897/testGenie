// src/app/layout.js
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { DashboardProvider } from './dashboard/DashboardContext'; // ✅ Import provider

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata = {
  title: 'TestGenie',
  description: 'AI-powered QA test case generator and analytics',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-100`}
      >
        {/* ✅ Wrap entire app in provider */}
        <DashboardProvider>{children}</DashboardProvider>
      </body>
    </html>
  );
}
