import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Job Importer System',
  description: 'Scalable Job Importer with Queue Processing & History Tracking',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

