'use client'

import { useRouter } from 'next/navigation'
import { useApp } from '@/lib/context'

export default function Onboarding() {
  const router = useRouter()
  const { completeOnboarding } = useApp()

  const handleStart = () => {
    completeOnboarding()
    router.push('/add')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-md text-center">
        <div className="text-6xl mb-6">🌤️</div>

        <h1 className="text-3xl font-bold text-white mb-4">
          Sports Weather
        </h1>

        <p className="text-gray-400 mb-8 leading-relaxed">
          Météo contextuelle pour vos activités outdoor.
          Obtenez des conditions optimisées pour la pêche, le VTT, le ski, le golf ou la randonnée.
        </p>

        <div className="grid grid-cols-5 gap-3 mb-10">
          {[
            { icon: '🎣', label: 'Pêche' },
            { icon: '🚵', label: 'VTT' },
            { icon: '⛷️', label: 'Ski' },
            { icon: '⛳', label: 'Golf' },
            { icon: '🥾', label: 'Rando' },
          ].map(({ icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-1">
              <span className="text-2xl">{icon}</span>
              <span className="text-xs text-gray-500">{label}</span>
            </div>
          ))}
        </div>

        <button
          onClick={handleStart}
          className="w-full py-4 bg-[#7dd3fc] text-[#0d1b2a] font-semibold rounded-xl hover:bg-[#67c7f5] transition-colors"
        >
          Commencer
        </button>
      </div>
    </div>
  )
}
