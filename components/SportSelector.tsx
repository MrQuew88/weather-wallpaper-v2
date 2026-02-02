'use client'

import type { SportType } from '@/lib/sports'

interface SportOption {
  id: SportType
  icon: string
  label: string
}

const sportOptions: SportOption[] = [
  { id: 'fishing', icon: '🎣', label: 'Pêche' },
  { id: 'mtb', icon: '🚵', label: 'VTT' },
  { id: 'ski', icon: '⛷️', label: 'Ski' },
  { id: 'golf', icon: '⛳', label: 'Golf' },
  { id: 'hiking', icon: '🥾', label: 'Randonnée' },
]

interface SportSelectorProps {
  value: SportType | null
  onChange: (sport: SportType) => void
}

export default function SportSelector({ value, onChange }: SportSelectorProps) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {sportOptions.map(({ id, icon, label }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-all ${
            value === id
              ? 'bg-white/10 ring-2 ring-[#7dd3fc]'
              : 'bg-white/5 hover:bg-white/10'
          }`}
        >
          <span className="text-2xl">{icon}</span>
          <span className="text-xs text-gray-300">{label}</span>
        </button>
      ))}
    </div>
  )
}

export function getSportIcon(sport: SportType): string {
  return sportOptions.find(s => s.id === sport)?.icon || '🏃'
}

export function getSportLabel(sport: SportType): string {
  return sportOptions.find(s => s.id === sport)?.label || sport
}
