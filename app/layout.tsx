import type { Metadata } from 'next'
import { JetBrains_Mono } from 'next/font/google'
import { AppProvider } from '@/lib/context'
import './globals.css'

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Sports Weather',
  description: 'Météo contextuelle pour vos sports outdoor favoris',
  keywords: ['météo', 'sport', 'pêche', 'ski', 'golf', 'randonnée', 'vtt'],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr">
      <body className={`${jetbrainsMono.variable} font-mono antialiased bg-[#0d1b2a] text-white min-h-screen`}>
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  )
}
