import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import profile from '@/features/portfolio/profile.json'
import '@fontsource/press-start-2p/latin-400.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/dm-sans/latin-700.css'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://bhargavthakar.vercel.app'),
  title: profile.name,
  description:
    "A little village. A developer's world. Explore Bhargav Thakar’s front-end work, experience and projects in an interactive Indian village.",
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: profile.name,
    title: profile.name,
    description: "A little village. A developer's world.",
    images: [
      {
        url: '/assets/village/social.png',
        width: 1200,
        height: 630,
        alt: 'The tea stall and banyan tree at Chai Pe Charcha Chowk',
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
  icons: { icon: '/assets/village/visitor.png' },
}
export const viewport: Viewport = { themeColor: '#f5edda', colorScheme: 'light' }
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
