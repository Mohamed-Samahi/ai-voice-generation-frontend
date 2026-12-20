import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { IBM_Plex_Sans_Arabic } from 'next/font/google';

import { AppProviders } from '@/providers/app-providers';

import { connection } from 'next/server';

import './globals.css';

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],

  weight: ['400', '500', '600', '700'],

  variable: '--font-ibm-plex-arabic',

  display: 'swap',

  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: 'التسجيل الصوتي',
    template: '%s | التسجيل الصوتي',
  },

  description:
    'منصة لإنشاء التسجيلات الصوتية العربية ومراجعة النطق وتصحيحه.',

  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#418764',

  width: 'device-width',

  initialScale: 1,

  viewportFit: 'cover',
};

interface RootLayoutProps {
  children: ReactNode;
}

export default async function RootLayout({
  children,
}: RootLayoutProps) {
  await connection();
  return (
    <html
      lang="ar"
      dir="rtl"
      className={ibmPlexSansArabic.variable}
    >
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}