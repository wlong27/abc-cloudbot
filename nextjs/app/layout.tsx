import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CloudBot — AWS Security Evaluation',
  description: 'AI-powered AWS cloud security compliance evaluation',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-gray-900 text-gray-100">{children}</body>
    </html>
  )
}
