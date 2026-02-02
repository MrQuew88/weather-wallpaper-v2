'use client'

import { useApp } from '@/lib/context'
import type { Lang } from '@/lib/i18n'

const languages: { code: Lang; label: string }[] = [
  { code: 'fr', label: 'FR' },
  { code: 'en', label: 'EN' },
]

export default function Header() {
  const { lang, setLang } = useApp()

  return (
    <header className="sticky top-0 z-50 bg-[#0d1b2a]/95 backdrop-blur border-b border-white/10">
      <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🌤️</span>
          <span className="font-semibold text-white">Sports Weather</span>
        </div>

        <div className="flex gap-1">
          {languages.map(({ code, label }) => (
            <button
              key={code}
              onClick={() => setLang(code)}
              className={`px-3 py-1.5 text-sm font-medium rounded transition-colors ${
                lang === code
                  ? 'bg-white/10 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
