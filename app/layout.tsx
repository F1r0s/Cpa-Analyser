import type { Metadata } from 'next';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://cpa-research-hub.vercel.app';

export const metadata: Metadata = {
  title: 'CPA Research Hub — Games & Movies Niche Intelligence',
  description:
    'Research search volume, competition difficulty, and top countries for any game or movie. Pull live data from Google Trends, YouTube, and TikTok to power your CPA marketing campaigns.',
  keywords: [
    'CPA marketing',
    'search volume',
    'competition analysis',
    'game marketing',
    'movie marketing',
    'Google Trends',
    'TikTok analytics',
    'YouTube analytics',
    'digital marketing research',
  ],
  authors: [{ name: 'CPA Research Hub' }],
  robots: 'index, follow',
  openGraph: {
    title: 'CPA Research Hub — Games & Movies Niche Intelligence',
    description:
      'Live search volume, competition difficulty & geo-interest for any game or movie title.',
    url: siteUrl,
    siteName: 'CPA Research Hub',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CPA Research Hub',
    description: 'Live search volume & competition data for CPA marketers.',
  },
  metadataBase: new URL(siteUrl),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <div className="app-wrapper">{children}</div>
      </body>
    </html>
  );
}
